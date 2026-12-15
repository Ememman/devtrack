import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { IsNumber, IsOptional, IsString } from 'class-validator';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ProductivityService } from './productivity.service';

class CreateFocusSessionDto {
  @IsString()
  title!: string;

  @IsString()
  @IsOptional()
  projectId?: string;

  @IsNumber()
  @IsOptional()
  targetMinutes?: number;

  @IsNumber()
  @IsOptional()
  breakMinutes?: number;
}

class UpdateFocusSessionDto {
  @IsString()
  @IsOptional()
  status?: 'active' | 'paused' | 'completed' | 'cancelled';

  @IsNumber()
  @IsOptional()
  actualProductiveSeconds?: number;

  @IsNumber()
  @IsOptional()
  distractionSeconds?: number;

  @IsNumber()
  @IsOptional()
  idleSeconds?: number;

  @IsNumber()
  @IsOptional()
  interruptionsCount?: number;
}

@Controller()
export class ProductivityController {
  constructor(private readonly productivityService: ProductivityService) {}

  @Get('productivity/daily')
  getDaily(
    @CurrentUser() user: AuthenticatedUser,
    @Query('date') date?: string,
  ) {
    return this.productivityService.getProductivitySummary(user.userId, 'daily', date);
  }

  @Get('productivity/weekly')
  getWeekly(
    @CurrentUser() user: AuthenticatedUser,
    @Query('date') date?: string,
  ) {
    return this.productivityService.getProductivitySummary(user.userId, 'weekly', date);
  }

  @Get('productivity/monthly')
  getMonthly(
    @CurrentUser() user: AuthenticatedUser,
    @Query('date') date?: string,
  ) {
    return this.productivityService.getProductivitySummary(user.userId, 'monthly', date);
  }

  @Get('productivity/applications')
  getApplications(@CurrentUser() user: AuthenticatedUser) {
    return this.productivityService.getApplicationsBreakdown(user.userId);
  }

  @Get('productivity/distractions')
  getDistractions(@CurrentUser() user: AuthenticatedUser) {
    return this.productivityService.getDistractionsReport(user.userId);
  }

  @Get('productivity/insights')
  getInsights(@CurrentUser() user: AuthenticatedUser) {
    return this.productivityService.getProductivityInsights(user.userId);
  }

  @Get('activities/timeline')
  getTimeline(
    @CurrentUser() user: AuthenticatedUser,
    @Query('date') date?: string,
    @Query('source') source?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.productivityService.getUnifiedTimeline(user.userId, {
      date,
      source,
      search,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Post('focus-sessions')
  createFocus(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateFocusSessionDto,
  ) {
    return this.productivityService.createFocusSession(user.userId, dto);
  }

  @Patch('focus-sessions/:id')
  updateFocus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateFocusSessionDto,
  ) {
    return this.productivityService.updateFocusSession(user.userId, id, dto);
  }

  @Get('focus-sessions')
  listFocus(@CurrentUser() user: AuthenticatedUser) {
    return this.productivityService.listFocusSessions(user.userId);
  }
}
