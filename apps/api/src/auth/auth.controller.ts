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
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import type { AuthenticatedUser } from './auth.types';
import { CurrentUser } from './decorators/current-user.decorator';
import { Public } from './decorators/public.decorator';
import { LoginDto } from './dto/login.dto';
import { LogoutDto } from './dto/logout.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterDto } from './dto/register.dto';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  private getFrontendUrl(): string {
    return this.configService.get<string>('FRONTEND_URL', 'http://localhost:3000');
  }

  @Public()
  @Post('register')
  register(@Body() dto: RegisterDto, @Req() req: Request) {
    return this.authService.register(dto, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto, @Req() req: Request) {
    return this.authService.login(dto, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(@Body() dto: RefreshTokenDto, @Req() req: Request) {
    return this.authService.refresh(dto.refreshToken, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });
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

  // --- Google OAuth 2.0 ---
  @Public()
  @Get('google')
  googleLogin(@Res() res: Response) {
    const url = this.authService.getGoogleAuthUrl();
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
    @Query('error') oauthError: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const frontendUrl = this.getFrontendUrl();
    if (oauthError || !code) {
      return res.redirect(
        `${frontendUrl}/login?error=${encodeURIComponent(oauthError ?? 'Google sign-in was cancelled')}`,
      );
    }
    try {
      const auth = await this.authService.handleGoogleCallback(code, {
        userAgent: req.headers['user-agent'],
        ipAddress: req.ip,
      });
      const qs = new URLSearchParams({
        accessToken: auth.tokens.accessToken,
        refreshToken: auth.tokens.refreshToken,
        expiresIn: auth.tokens.expiresIn,
      });
      return res.redirect(`${frontendUrl}/oauth/callback?${qs.toString()}`);
    } catch (err) {
      return res.redirect(
        `${frontendUrl}/login?error=${encodeURIComponent((err as Error).message)}`,
      );
    }
  }

  // --- GitHub OAuth 2.0 ---
  @Public()
  @Get('github')
  githubLogin(@Res() res: Response) {
    const url = this.authService.getGitHubAuthUrl();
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
    @Query('error') oauthError: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const frontendUrl = this.getFrontendUrl();
    if (oauthError || !code) {
      return res.redirect(
        `${frontendUrl}/login?error=${encodeURIComponent(oauthError ?? 'GitHub sign-in was cancelled')}`,
      );
    }
    try {
      const auth = await this.authService.handleGitHubCallback(code, {
        userAgent: req.headers['user-agent'],
        ipAddress: req.ip,
      });
      const qs = new URLSearchParams({
        accessToken: auth.tokens.accessToken,
        refreshToken: auth.tokens.refreshToken,
        expiresIn: auth.tokens.expiresIn,
      });
      return res.redirect(`${frontendUrl}/oauth/callback?${qs.toString()}`);
    } catch (err) {
      return res.redirect(
        `${frontendUrl}/login?error=${encodeURIComponent((err as Error).message)}`,
      );
    }
  }
}
