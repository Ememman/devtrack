import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
} from '@nestjs/common';
import type { AiSummaryProviderMode, AiSummaryScope } from '@devtrack/shared-types';
import { IsBoolean, IsIn, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AiSummariesService } from './ai-summaries.service';

class PreviewAiSummaryDto {
  @IsIn(['weekly_recap', 'standup_brief', 'retro_insights'])
  @IsOptional()
  scope?: AiSummaryScope;

  @IsNumber()
  @IsOptional()
  days?: number;

  @IsBoolean()
  @IsOptional()
  maskRepoNames?: boolean;

  @IsBoolean()
  @IsOptional()
  includeLanguages?: boolean;

  @IsBoolean()
  @IsOptional()
  includeCalendarMetrics?: boolean;
}

class GenerateAiSummaryDto extends PreviewAiSummaryDto {
  @IsString()
  @MaxLength(64)
  confirmPreviewHash!: string;

  @IsIn(['local', 'provider'])
  @IsOptional()
  providerMode?: AiSummaryProviderMode;
}

@Controller('ai-summaries')
export class AiSummariesController {
  constructor(private readonly aiSummariesService: AiSummariesService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.aiSummariesService.listSummaries(user.userId);
  }

  @Post('preview')
  preview(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PreviewAiSummaryDto,
  ) {
    return this.aiSummariesService.previewSummary(user.userId, dto);
  }

  @Post('generate')
  generate(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: GenerateAiSummaryDto,
  ) {
    return this.aiSummariesService.generateSummary(user.userId, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.aiSummariesService.deleteSummary(user.userId, id);
  }
}
