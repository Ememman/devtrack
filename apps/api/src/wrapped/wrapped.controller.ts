import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { WrappedService } from './wrapped.service';

@Controller()
export class WrappedController {
  constructor(private readonly wrappedService: WrappedService) {}

  @Get('wrapped/weekly')
  getWeekly(
    @CurrentUser() user: AuthenticatedUser,
    @Query('weekOffset') weekOffset?: string,
  ) {
    return this.wrappedService.getWeeklyRecap(
      user.userId,
      weekOffset ? Number(weekOffset) : 0,
    );
  }

  @Get('wrapped/monthly')
  getMonthly(
    @CurrentUser() user: AuthenticatedUser,
    @Query('year') year?: string,
    @Query('month') month?: string,
    @Query('refresh') refresh?: string,
  ) {
    const now = new Date();
    const y = year ? Number(year) : now.getUTCFullYear();
    const m = month ? Number(month) : now.getUTCMonth() + 1;
    return this.wrappedService.getOrGenerateMonthly(
      user.userId,
      y,
      m,
      refresh === 'true',
    );
  }

  @Get('wrapped/yearly')
  getYearly(
    @CurrentUser() user: AuthenticatedUser,
    @Query('year') year?: string,
    @Query('refresh') refresh?: string,
  ) {
    const y = year ? Number(year) : new Date().getUTCFullYear();
    return this.wrappedService.getOrGenerateYearly(
      user.userId,
      y,
      refresh === 'true',
    );
  }

  @Post('wrapped/share')
  createShareLink(
    @CurrentUser() user: AuthenticatedUser,
    @Body()
    body: {
      reportId: string;
      periodType: 'monthly' | 'yearly';
      maskPrivateRepos?: boolean;
      expiresInDays?: number;
    },
  ) {
    return this.wrappedService.createShareLink(user.userId, body);
  }

  @Get('wrapped/shares')
  listShareLinks(@CurrentUser() user: AuthenticatedUser) {
    return this.wrappedService.listShareLinks(user.userId);
  }

  @Delete('wrapped/share/:id')
  revokeShareLink(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.wrappedService.revokeShareLink(user.userId, id);
  }

  @Public()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @Get('wrapped/public/:token')
  async getPublicWrapped(
    @Param('token') token: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('Cache-Control', 'private, no-store');
    return this.wrappedService.getPublicWrappedByToken(token);
  }

  @Get('wrapped/:id')
  getById(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.wrappedService.getById(user.userId, id);
  }

  @Get('insights')
  getInsights(@CurrentUser() user: AuthenticatedUser) {
    return this.wrappedService.getInsights(user.userId);
  }
}
