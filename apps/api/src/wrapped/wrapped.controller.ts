import { Controller, Get, Param, Query } from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { WrappedService } from './wrapped.service';

@Controller()
export class WrappedController {
  constructor(private readonly wrappedService: WrappedService) {}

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

  @Get('wrapped/:id')
  getById(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.wrappedService.getById(user.userId, id);
  }

  @Get('insights')
  getInsights(@CurrentUser() user: AuthenticatedUser) {
    return this.wrappedService.getInsights(user.userId);
  }
}
