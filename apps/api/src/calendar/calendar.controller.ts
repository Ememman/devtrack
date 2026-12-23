import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CalendarService } from './calendar.service';

class AddIcsUrlDto {
  @IsString()
  @MaxLength(80)
  name!: string;

  @IsString()
  @MaxLength(2048)
  feedUrl!: string;

  @IsBoolean()
  @IsOptional()
  storeTitles?: boolean;
}

class ImportIcsDto {
  @IsString()
  @MaxLength(80)
  name!: string;

  @IsString()
  icsContent!: string;

  @IsBoolean()
  @IsOptional()
  storeTitles?: boolean;
}

@Controller('calendar')
export class CalendarController {
  constructor(private readonly calendarService: CalendarService) {}

  @Get('sources')
  listSources(@CurrentUser() user: AuthenticatedUser) {
    return this.calendarService.listSources(user.userId);
  }

  @Post('sources')
  addSource(@CurrentUser() user: AuthenticatedUser, @Body() dto: AddIcsUrlDto) {
    return this.calendarService.addIcsUrlSource(user.userId, dto);
  }

  @Post('import-ics')
  importIcs(@CurrentUser() user: AuthenticatedUser, @Body() dto: ImportIcsDto) {
    return this.calendarService.importIcsText(user.userId, dto);
  }

  @Post('sources/:id/sync')
  syncSource(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.calendarService.syncSource(user.userId, id);
  }

  @Delete('sources/:id')
  deleteSource(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.calendarService.deleteSource(user.userId, id);
  }

  @Get('summary')
  getSummary(
    @CurrentUser() user: AuthenticatedUser,
    @Query('days') days?: string,
  ) {
    return this.calendarService.getSummary(user.userId, days ? Number(days) : 14);
  }
}
