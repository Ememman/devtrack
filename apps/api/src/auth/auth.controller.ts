import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { randomBytes } from 'crypto';
import type { Request, Response } from 'express';
import { AuditService } from '../audit/audit.service';
import { AuthService } from './auth.service';
import type { AuthenticatedUser } from './auth.types';
import {
  assertValidCsrf,
  CSRF_TOKEN_COOKIE,
  CSRF_TOKEN_HEADER,
  generateCsrfToken,
  REFRESH_TOKEN_COOKIE,
} from './csrf.util';
import { CurrentUser } from './decorators/current-user.decorator';
import { Public } from './decorators/public.decorator';
import { LoginDto } from './dto/login.dto';
import { LogoutDto } from './dto/logout.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterDto } from './dto/register.dto';

class OAuthExchangeDto {
  @IsString()
  @MinLength(16)
  code!: string;
}

class TokenOnlyDto {
  @IsString()
  @MinLength(16)
  token!: string;
}

class PasswordResetRequestDto {
  @IsEmail()
  email!: string;
}

class PasswordResetConfirmDto {
  @IsString()
  @MinLength(16)
  token!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword!: string;
}

class TotpCodeDto {
  @IsString()
  @MinLength(6)
  @MaxLength(16)
  code!: string;
}

const OAUTH_STATE_COOKIE = 'devtrack_oauth_state';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
  ) {}

  private getFrontendUrl(): string {
    return this.configService.get<string>('FRONTEND_URL', 'http://localhost:3000');
  }

  private isProduction(): boolean {
    return this.configService.get<string>('NODE_ENV') === 'production';
  }

  private setOAuthStateCookie(res: Response): string {
    const state = randomBytes(24).toString('hex');
    res.cookie(OAUTH_STATE_COOKIE, state, {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.isProduction(),
      maxAge: 10 * 60 * 1000,
    });
    return state;
  }

  private setSessionCookies(res: Response, refreshToken: string): void {
    const secure = this.isProduction();
    const maxAge = 7 * 24 * 60 * 60 * 1000;
    const apiPrefix = this.configService.get<string>('API_PREFIX', 'api/v1');

    res.cookie(REFRESH_TOKEN_COOKIE, refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: `/${apiPrefix}/auth`,
      maxAge,
    });

    // Double-submit CSRF cookie (readable by same-origin JS, echoed in X-CSRF-Token)
    res.cookie(CSRF_TOKEN_COOKIE, generateCsrfToken(), {
      httpOnly: false,
      sameSite: 'lax',
      secure,
      path: '/',
      maxAge,
    });
  }

  private clearSessionCookies(res: Response): void {
    const secure = this.isProduction();
    const apiPrefix = this.configService.get<string>('API_PREFIX', 'api/v1');

    res.clearCookie(REFRESH_TOKEN_COOKIE, {
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: `/${apiPrefix}/auth`,
    });
    res.clearCookie(CSRF_TOKEN_COOKIE, {
      httpOnly: false,
      sameSite: 'lax',
      secure,
      path: '/',
    });
  }

  private getHeaderCsrf(req: Request): string | undefined {
    const raw = req.headers[CSRF_TOKEN_HEADER];
    return Array.isArray(raw) ? raw[0] : raw;
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('register')
  async register(
    @Body() dto: RegisterDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.register(dto, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    this.setSessionCookies(res, result.tokens.refreshToken);
    return result;
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    this.setSessionCookies(res, result.tokens.refreshToken);
    void this.auditService.record({
      userId: result.user.id,
      action: 'auth.login',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: { method: 'password', totpUsed: Boolean(dto.totpCode) },
    });
    return result;
  }

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Body() dto: RefreshTokenDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
    const cookieRefresh = cookies[REFRESH_TOKEN_COOKIE];
    let token = dto.refreshToken;

    if (!token && cookieRefresh) {
      assertValidCsrf(cookies[CSRF_TOKEN_COOKIE], this.getHeaderCsrf(req));
      token = cookieRefresh;
    }

    if (!token) {
      throw new UnauthorizedException('Missing refresh token');
    }

    const result = await this.authService.refresh(token, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
    this.setSessionCookies(res, result.tokens.refreshToken);
    return result;
  }

  @Public()
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @Post('oauth/exchange')
  @HttpCode(HttpStatus.OK)
  exchangeOAuthCode(
    @Body() dto: OAuthExchangeDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = this.authService.consumeOAuthExchangeCode(dto.code);
    this.setSessionCookies(res, result.tokens.refreshToken);
    return result;
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Body() dto: LogoutDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
    const cookieRefresh = cookies[REFRESH_TOKEN_COOKIE];
    if (cookieRefresh && !dto.refreshToken) {
      assertValidCsrf(cookies[CSRF_TOKEN_COOKIE], this.getHeaderCsrf(req));
    }

    const result = await this.authService.logout(
      currentUser.userId,
      dto.refreshToken ?? cookieRefresh,
    );
    this.clearSessionCookies(res);
    return result;
  }

  @Get('me')
  me(@CurrentUser() currentUser: AuthenticatedUser) {
    return this.authService.getCurrentProfile(currentUser.userId);
  }

  // --- Email Verification ---
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('verify-email/request')
  @HttpCode(HttpStatus.OK)
  requestEmailVerification(@CurrentUser() currentUser: AuthenticatedUser) {
    return this.authService.requestEmailVerification(currentUser.userId);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('verify-email/confirm')
  @HttpCode(HttpStatus.OK)
  confirmEmailVerification(@Body() dto: TokenOnlyDto) {
    return this.authService.confirmEmailVerification(dto.token);
  }

  // --- Password Reset ---
  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('password-reset/request')
  @HttpCode(HttpStatus.OK)
  requestPasswordReset(@Body() dto: PasswordResetRequestDto) {
    return this.authService.requestPasswordReset(dto.email);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('password-reset/confirm')
  @HttpCode(HttpStatus.OK)
  confirmPasswordReset(@Body() dto: PasswordResetConfirmDto) {
    return this.authService.confirmPasswordReset(dto.token, dto.newPassword);
  }

  // --- TOTP 2FA ---
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('2fa/setup')
  @HttpCode(HttpStatus.OK)
  setupTotp(@CurrentUser() currentUser: AuthenticatedUser) {
    return this.authService.setupTotp(currentUser.userId);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('2fa/enable')
  @HttpCode(HttpStatus.OK)
  async enableTotp(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Body() dto: TotpCodeDto,
    @Req() req: Request,
  ) {
    const res = await this.authService.enableTotp(currentUser.userId, dto.code);
    void this.auditService.record({
      userId: currentUser.userId,
      action: 'auth.2fa_enabled',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return res;
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('2fa/disable')
  @HttpCode(HttpStatus.OK)
  async disableTotp(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Body() dto: TotpCodeDto,
    @Req() req: Request,
  ) {
    const res = await this.authService.disableTotp(currentUser.userId, dto.code);
    void this.auditService.record({
      userId: currentUser.userId,
      action: 'auth.2fa_disabled',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return res;
  }

  // --- Active Sessions Management ---
  @Get('sessions')
  listSessions(@CurrentUser() currentUser: AuthenticatedUser, @Req() req: Request) {
    const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
    return this.authService.listActiveSessions(
      currentUser.userId,
      cookies[REFRESH_TOKEN_COOKIE],
    );
  }

  @Delete('sessions/:id')
  async revokeSession(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    const res = await this.authService.revokeSessionById(currentUser.userId, id);
    void this.auditService.record({
      userId: currentUser.userId,
      action: 'auth.session_revoked',
      ipAddress: req.ip,
      metadata: { sessionId: id },
    });
    return res;
  }

  @Post('sessions/revoke-others')
  @HttpCode(HttpStatus.OK)
  async revokeOtherSessions(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Req() req: Request,
  ) {
    const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
    const res = await this.authService.revokeOtherSessions(
      currentUser.userId,
      cookies[REFRESH_TOKEN_COOKIE],
    );
    void this.auditService.record({
      userId: currentUser.userId,
      action: 'auth.other_sessions_revoked',
      ipAddress: req.ip,
      metadata: { revokedCount: res.revokedCount },
    });
    return res;
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.OK)
  async logoutAll(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.logoutAll(currentUser.userId);
    this.clearSessionCookies(res);
    void this.auditService.record({
      userId: currentUser.userId,
      action: 'auth.logout_all',
      ipAddress: req.ip,
      metadata: { revokedCount: result.revokedCount },
    });
    return result;
  }

  @Post('unlink-provider')
  @HttpCode(HttpStatus.OK)
  async unlinkProvider(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Body()
    body: {
      provider: 'google' | 'github';
      currentPassword?: string;
      totpCode?: string;
    },
    @Req() req: Request,
  ) {
    if (body?.provider !== 'google' && body?.provider !== 'github') {
      throw new UnauthorizedException('Unsupported OAuth provider');
    }
    const result = await this.authService.unlinkOAuthProviderWithStepUp(
      currentUser.userId,
      body.provider,
      { currentPassword: body.currentPassword, totpCode: body.totpCode },
    );
    void this.auditService.record({
      userId: currentUser.userId,
      action: 'auth.provider_unlinked',
      ipAddress: req.ip,
      metadata: { provider: body.provider },
    });
    return result;
  }

  // --- Google OAuth 2.0 (CSRF state protected + one-time exchange code) ---
  @Public()
  @Get('google')
  googleLogin(@Res() res: Response) {
    const state = this.setOAuthStateCookie(res);
    const url = this.authService.getGoogleAuthUrl(state);
    if (!url) {
      return res.redirect(
        `${this.getFrontendUrl()}/login?error=${encodeURIComponent(
          'Google OAuth is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in apps/api/.env.',
        )}`,
      );
    }
    return res.redirect(url);
  }

  @Public()
  @Get('google/callback')
  async googleCallback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') oauthError: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const frontendUrl = this.getFrontendUrl();
    const expectedState = (req.cookies as Record<string, string | undefined>)?.[
      OAUTH_STATE_COOKIE
    ];
    res.clearCookie(OAUTH_STATE_COOKIE);

    if (oauthError || !code) {
      return res.redirect(
        `${frontendUrl}/login?error=${encodeURIComponent(oauthError ?? 'Google sign-in was cancelled')}`,
      );
    }
    if (!this.authService.verifyOAuthState(expectedState, state)) {
      return res.redirect(
        `${frontendUrl}/login?error=${encodeURIComponent('Invalid OAuth state. Please try signing in again.')}`,
      );
    }

    try {
      const auth = await this.authService.handleGoogleCallback(code, {
        userAgent: req.headers['user-agent'],
        ipAddress: req.ip,
      });
      const exchangeCode = this.authService.createOAuthExchangeCode(auth);
      return res.redirect(
        `${frontendUrl}/oauth/callback?code=${encodeURIComponent(exchangeCode)}`,
      );
    } catch (err) {
      return res.redirect(
        `${frontendUrl}/login?error=${encodeURIComponent((err as Error).message)}`,
      );
    }
  }

  // --- GitHub OAuth 2.0 (CSRF state protected + one-time exchange code) ---
  @Public()
  @Get('github')
  githubLogin(@Res() res: Response) {
    const state = this.setOAuthStateCookie(res);
    const url = this.authService.getGitHubAuthUrl(state);
    if (!url) {
      return res.redirect(
        `${this.getFrontendUrl()}/login?error=${encodeURIComponent(
          'GitHub OAuth is not configured yet. Add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in apps/api/.env.',
        )}`,
      );
    }
    return res.redirect(url);
  }

  @Public()
  @Get('github/callback')
  async githubCallback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') oauthError: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const frontendUrl = this.getFrontendUrl();
    const expectedState = (req.cookies as Record<string, string | undefined>)?.[
      OAUTH_STATE_COOKIE
    ];
    res.clearCookie(OAUTH_STATE_COOKIE);

    if (oauthError || !code) {
      return res.redirect(
        `${frontendUrl}/login?error=${encodeURIComponent(oauthError ?? 'GitHub sign-in was cancelled')}`,
      );
    }
    if (!this.authService.verifyOAuthState(expectedState, state)) {
      return res.redirect(
        `${frontendUrl}/login?error=${encodeURIComponent('Invalid OAuth state. Please try signing in again.')}`,
      );
    }

    try {
      const auth = await this.authService.handleGitHubCallback(code, {
        userAgent: req.headers['user-agent'],
        ipAddress: req.ip,
      });
      const exchangeCode = this.authService.createOAuthExchangeCode(auth);
      return res.redirect(
        `${frontendUrl}/oauth/callback?code=${encodeURIComponent(exchangeCode)}`,
      );
    } catch (err) {
      return res.redirect(
        `${frontendUrl}/login?error=${encodeURIComponent((err as Error).message)}`,
      );
    }
  }
}
