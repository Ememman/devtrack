import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Query,
  type RawBodyRequest,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'crypto';
import type { Request } from 'express';
import { ConfigService } from '@nestjs/config';
import { IsArray, IsString, MinLength } from 'class-validator';
import { AuditService } from '../audit/audit.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { verifyGitHubWebhookSignature } from '../common/crypto.util';
import { GitHubService } from './github.service';

class ConnectGitHubDto {
  @IsString()
  @MinLength(10)
  accessToken!: string;
}

class UpdateRepoTechnologiesDto {
  @IsArray()
  @IsString({ each: true })
  technologies!: string[];
}

@Controller()
export class GitHubController {
  constructor(
    private readonly githubService: GitHubService,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
  ) {}

  @Get('github/profile')
  getProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.githubService.getProfile(user.userId);
  }

  @Post('github/connect')
  connect(@CurrentUser() user: AuthenticatedUser, @Body() dto: ConnectGitHubDto) {
    return this.githubService.connectWithToken(user.userId, dto.accessToken);
  }

  @Delete('github/disconnect')
  disconnect(@CurrentUser() user: AuthenticatedUser) {
    return this.githubService.disconnect(user.userId);
  }

  @Post('github/sync')
  sync(@CurrentUser() user: AuthenticatedUser) {
    return this.githubService.syncUserGitHub(user.userId, 'manual');
  }

  @Get('github/sync-status')
  syncStatus(@CurrentUser() user: AuthenticatedUser) {
    return this.githubService.getSyncStatus(user.userId);
  }

  @Get('github/attention-inbox')
  getAttentionInbox(
    @CurrentUser() user: AuthenticatedUser,
    @Query('staleDays') staleDays?: string,
  ) {
    return this.githubService.getAttentionInbox(
      user.userId,
      staleDays ? Number(staleDays) : 5,
    );
  }

  @Get('github/ci-metrics')
  getCiMetrics(
    @CurrentUser() user: AuthenticatedUser,
    @Query('days') days?: string,
  ) {
    return this.githubService.getCiDeploymentMetrics(
      user.userId,
      days ? Number(days) : 30,
    );
  }

  @Get('repositories')
  listRepositories(
    @CurrentUser() user: AuthenticatedUser,
    @Query('search') search?: string,
    @Query('language') language?: string,
    @Query('visibility') visibility?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.githubService.listRepositories(user.userId, {
      search,
      language,
      visibility,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get('repositories/:id')
  getRepository(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.githubService.getRepositoryDetail(user.userId, id);
  }

  @Get('repositories/:id/analytics')
  getRepositoryAnalytics(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.githubService.getRepositoryDetail(user.userId, id);
  }

  @Patch('repositories/:id/technologies')
  updateRepoTech(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateRepoTechnologiesDto,
  ) {
    return this.githubService.updateRepositoryTechnologies(
      user.userId,
      id,
      dto.technologies,
    );
  }

  @Get('commits')
  listCommits(
    @CurrentUser() user: AuthenticatedUser,
    @Query('search') search?: string,
    @Query('repository') repository?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.githubService.listCommits(user.userId, {
      search,
      repository,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get('issues')
  listIssues(
    @CurrentUser() user: AuthenticatedUser,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.githubService.listIssues(user.userId, {
      search,
      status,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get('pull-requests')
  listPullRequests(
    @CurrentUser() user: AuthenticatedUser,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.githubService.listPullRequests(user.userId, {
      search,
      status,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get('activities/summary')
  getSummary(@CurrentUser() user: AuthenticatedUser) {
    return this.githubService.getActivitiesSummary(user.userId);
  }

  @Get('github/contributions/day')
  getDayContributions(
    @CurrentUser() user: AuthenticatedUser,
    @Query('date') date: string,
  ) {
    return this.githubService.getDayContributions(user.userId, date);
  }

  @Get('github/engineering-metrics')
  getEngineeringMetrics(
    @CurrentUser() user: AuthenticatedUser,
    @Query('days') days?: string,
  ) {
    return this.githubService.getEngineeringMetrics(
      user.userId,
      days ? Number(days) : 90,
    );
  }

  @Public()
  @Post('webhooks/github')
  async handleWebhook(
    @Headers('x-github-event') eventType: string,
    @Headers('x-github-delivery') deliveryId: string | undefined,
    @Headers('x-hub-signature-256') signature: string | undefined,
    @Req() req: RawBodyRequest<Request>,
    @Body() payload: Record<string, unknown>,
  ) {
    const secret = this.configService.get<string>('GITHUB_WEBHOOK_SECRET');
    const isProd = this.configService.get<string>('NODE_ENV') === 'production';
    if (!secret && isProd) {
      throw new UnauthorizedException('GitHub webhook secret is not configured');
    }
    if (secret) {
      const rawPayload = req.rawBody
        ? req.rawBody.toString('utf8')
        : JSON.stringify(payload);
      const valid = verifyGitHubWebhookSignature(rawPayload, signature, secret);
      if (!valid) {
        throw new UnauthorizedException('Invalid GitHub webhook signature');
      }
    }
    const allowedEvents = new Set([
      'push',
      'pull_request',
      'issues',
      'release',
      'repository',
      'ping',
    ]);
    const normalizedEvent = (eventType ?? 'unknown').toLowerCase();
    if (!allowedEvents.has(normalizedEvent)) {
      return { received: true, ignored: true, eventType: normalizedEvent };
    }

    const claimed = await this.auditService.claimWebhookDelivery(
      deliveryId,
      'github',
      normalizedEvent,
    );
    if (!claimed) {
      return { received: true, duplicate: true };
    }
    return this.githubService.handleWebhookEvent(normalizedEvent, payload);
  }

  @Public()
  @Post('github/cron/sync-all')
  async triggerCronSyncAll(@Headers('x-cron-secret') providedSecret?: string) {
    const expectedSecret = this.configService.get<string>('CRON_SYNC_SECRET');
    if (!expectedSecret || !providedSecret) {
      throw new UnauthorizedException('Invalid or missing cron secret');
    }
    const a = Buffer.from(expectedSecret, 'utf8');
    const b = Buffer.from(providedSecret, 'utf8');
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Invalid or missing cron secret');
    }
    return this.githubService.runScheduledFallbackSync();
  }
}
