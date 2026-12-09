import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import { IsString, MinLength } from 'class-validator';
import { randomBytes } from 'crypto';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import type { AuthenticatedUser } from './auth.types';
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

const OAUTH_STATE_COOKIE = 'devtrack_oauth_state';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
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

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('register')
  register(@Body() dto: RegisterDto, @Req() req: Request) {
    return this.authService.register(dto, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto, @Req() req: Request) {
    return this.authService.login(dto, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
  }

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(@Body() dto: RefreshTokenDto, @Req() req: Request) {
    return this.authService.refresh(dto.refreshToken, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
  }

  @Public()
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @Post('oauth/exchange')
  @HttpCode(HttpStatus.OK)
  exchangeOAuthCode(@Body() dto: OAuthExchangeDto) {
    return this.authService.consumeOAuthExchangeCode(dto.code);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Body() dto: LogoutDto,
  ) {
    return this.authService.logout(currentUser.userId, dto.refreshToken);
  }

  @Get('me')
  me(@CurrentUser() currentUser: AuthenticatedUser) {
    return this.authService.getCurrentProfile(currentUser.userId);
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
