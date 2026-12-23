import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AuditService } from '../audit/audit.service';
import type { AuthenticatedUser } from './auth.types';
import { CSRF_TOKEN_COOKIE, generateCsrfToken, REFRESH_TOKEN_COOKIE } from './csrf.util';
import { CurrentUser } from './decorators/current-user.decorator';
import { Public } from './decorators/public.decorator';
import { PasskeyService } from './passkey.service';

@Controller('auth/passkeys')
export class PasskeyController {
  constructor(
    private readonly passkeyService: PasskeyService,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
  ) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.passkeyService.listPasskeys(user.userId);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('register/options')
  @HttpCode(HttpStatus.OK)
  registerOptions(@CurrentUser() user: AuthenticatedUser) {
    return this.passkeyService.createRegistrationOptions(user.userId);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('register/verify')
  @HttpCode(HttpStatus.CREATED)
  async registerVerify(
    @CurrentUser() user: AuthenticatedUser,
    @Body()
    body: {
      challenge: string;
      credentialId: string;
      clientDataJSON: string;
      publicKeySpki: string;
      algorithm?: number;
      name?: string;
      transports?: string[];
    },
    @Req() req: Request,
  ) {
    const res = await this.passkeyService.verifyRegistration(user.userId, body);
    void this.auditService.record({
      userId: user.userId,
      action: 'auth.passkey_registered',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: { name: res.name, algorithm: res.algorithm },
    });
    return res;
  }

  @Delete(':id')
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Req() req: Request,
  ) {
    const headers = req.headers as Record<string, string | string[] | undefined>;
    const headerVal = (k: string) => {
      const v = headers[k];
      return Array.isArray(v) ? v[0] : v;
    };
    const res = await this.passkeyService.removePasskey(user.userId, id, {
      currentPassword: headerVal('x-step-up-password'),
      totpCode: headerVal('x-step-up-totp'),
    });
    void this.auditService.record({
      userId: user.userId,
      action: 'auth.passkey_removed',
      ipAddress: req.ip,
      metadata: { passkeyId: id },
    });
    return res;
  }

  @Public()
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @Post('login/options')
  @HttpCode(HttpStatus.OK)
  loginOptions(@Body() body: { email?: string }) {
    return this.passkeyService.createLoginOptions(body?.email);
  }

  @Public()
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  @Post('login/verify')
  @HttpCode(HttpStatus.OK)
  async loginVerify(
    @Body()
    body: {
      challenge: string;
      credentialId: string;
      clientDataJSON: string;
      authenticatorData: string;
      signature: string;
    },
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.passkeyService.verifyLogin(body, {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
    });

    const secure = this.configService.get<string>('NODE_ENV') === 'production';
    const maxAge = 7 * 24 * 60 * 60 * 1000;
    const apiPrefix = this.configService.get<string>('API_PREFIX', 'api/v1');
    res.cookie(REFRESH_TOKEN_COOKIE, result.tokens.refreshToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: `/${apiPrefix}/auth`,
      maxAge,
    });
    res.cookie(CSRF_TOKEN_COOKIE, generateCsrfToken(), {
      httpOnly: false,
      sameSite: 'lax',
      secure,
      path: '/',
      maxAge,
    });

    void this.auditService.record({
      userId: result.user.id,
      action: 'auth.login',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      metadata: { method: 'passkey' },
    });

    return result;
  }
}
