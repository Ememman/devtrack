import { BadRequestException, Body, Controller, Delete, Get, Patch, Post, Res } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { IsBoolean, IsIn, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';
import type { Response } from 'express';
import { Connection, Model, Types } from 'mongoose';
import { AuditService } from '../audit/audit.service';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CSRF_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from '../auth/csrf.util';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { DataLifecycleService } from '../productivity/data-lifecycle.service';
import {
  ActivitySegment,
  ActivitySegmentDocument,
  Goal,
  GoalDocument,
  JournalEntry,
  JournalEntryDocument,
  Project,
  ProjectDocument,
  Repository,
  RepositoryDocument,
  Session,
  SessionDocument,
  User,
  UserDocument,
  UserPreference,
  UserPreferenceDocument,
} from '../schemas';

class UpdateSettingsDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @MaxLength(500_000)
  @IsOptional()
  avatarUrl?: string;

  @IsString()
  @IsOptional()
  timezone?: string;

  @IsString()
  @IsOptional()
  theme?: 'dark' | 'light' | 'system';

  @IsNumber()
  @IsOptional()
  idleThresholdMinutes?: number;

  @IsBoolean()
  @IsOptional()
  includeNeutralInProductivity?: boolean;

  @IsIn([0, 1])
  @IsOptional()
  weekStartsOn?: 0 | 1;

  @IsIn([0, 90, 180, 365])
  @IsOptional()
  rawSegmentRetentionDays?: 0 | 90 | 180 | 365;
}

@Controller('settings')
export class SettingsController {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(UserPreference.name)
    private readonly prefModel: Model<UserPreferenceDocument>,
    @InjectModel(Session.name) private readonly sessionModel: Model<SessionDocument>,
    @InjectModel(Repository.name) private readonly repoModel: Model<RepositoryDocument>,
    @InjectModel(Project.name) private readonly projectModel: Model<ProjectDocument>,
    @InjectModel(JournalEntry.name)
    private readonly journalModel: Model<JournalEntryDocument>,
    @InjectModel(Goal.name) private readonly goalModel: Model<GoalDocument>,
    @InjectModel(ActivitySegment.name)
    private readonly segmentModel: Model<ActivitySegmentDocument>,
    private readonly auditService: AuditService,
    private readonly dataLifecycleService: DataLifecycleService,
  ) {}

  @Get()
  async getSettings(@CurrentUser() user: AuthenticatedUser) {
    const userObjId = new Types.ObjectId(user.userId);
    const [account, preferences] = await Promise.all([
      this.userModel.findById(userObjId).lean().exec(),
      this.prefModel.findOne({ userId: userObjId }).lean().exec(),
    ]);
    return { account, preferences };
  }

  @Patch()
  async updateSettings(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateSettingsDto,
  ) {
    const userObjId = new Types.ObjectId(user.userId);
    if (dto.name || dto.timezone || dto.avatarUrl !== undefined) {
      await this.userModel.updateOne(
        { _id: userObjId },
        {
          $set: {
            ...(dto.name ? { name: dto.name.trim() } : {}),
            ...(dto.timezone ? { timezone: dto.timezone } : {}),
            ...(dto.avatarUrl !== undefined ? { avatarUrl: dto.avatarUrl } : {}),
          },
        },
      );
    }

    const prefUpdate: Record<string, unknown> = {};
    if (dto.timezone) prefUpdate.timezone = dto.timezone;
    if (dto.theme) prefUpdate.theme = dto.theme;
    if (dto.idleThresholdMinutes !== undefined) {
      prefUpdate.idleThresholdMinutes = dto.idleThresholdMinutes;
    }
    if (dto.includeNeutralInProductivity !== undefined) {
      prefUpdate.includeNeutralInProductivity = dto.includeNeutralInProductivity;
    }
    if (dto.weekStartsOn !== undefined) {
      prefUpdate.weekStartsOn = dto.weekStartsOn;
    }
    if (dto.rawSegmentRetentionDays !== undefined) {
      prefUpdate.rawSegmentRetentionDays = dto.rawSegmentRetentionDays;
    }

    const preferences = await this.prefModel.findOneAndUpdate(
      { userId: userObjId },
      { $set: prefUpdate },
      { upsert: true, new: true },
    );

    void this.auditService.record({
      userId: userObjId,
      action: 'settings.updated',
      metadata: { fields: Object.keys(prefUpdate) },
    });

    return { preferences };
  }

  @Post('retention/compact')
  async runRetentionCompaction(@CurrentUser() user: AuthenticatedUser) {
    const result = await this.dataLifecycleService.compactUserSegments(user.userId);
    void this.auditService.record({
      userId: new Types.ObjectId(user.userId),
      action: 'settings.retention_compacted',
      metadata: result as unknown as Record<string, unknown>,
    });
    return result;
  }

  @Get('export')
  async exportData(@CurrentUser() user: AuthenticatedUser) {
    const userObjId = new Types.ObjectId(user.userId);
    const [account, preferences, repositories, projects, journalEntries, goals, activitySegments] =
      await Promise.all([
        this.userModel.findById(userObjId).lean().exec(),
        this.prefModel.findOne({ userId: userObjId }).lean().exec(),
        this.repoModel.find({ userId: userObjId }).lean().exec(),
        this.projectModel.find({ userId: userObjId }).lean().exec(),
        this.journalModel.find({ userId: userObjId }).lean().exec(),
        this.goalModel.find({ userId: userObjId }).lean().exec(),
        this.segmentModel.find({ userId: userObjId }).limit(5000).lean().exec(),
      ]);

    void this.auditService.record({
      userId: userObjId,
      action: 'settings.data_exported',
    });

    return {
      exportedAt: new Date().toISOString(),
      account,
      preferences,
      repositories,
      projects,
      journalEntries,
      goals,
      activitySegments,
    };
  }

  @Delete('account')
  async deleteAccount(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { confirmation?: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    if (body?.confirmation && body.confirmation !== 'DELETE') {
      throw new BadRequestException('Type DELETE to confirm permanent account deletion');
    }
    const userObjId = new Types.ObjectId(user.userId);

    // Cascade hard-delete across EVERY registered Mongoose model containing a userId field
    const cascadeOps = Object.values(this.connection.models)
      .filter((model) => Boolean(model.schema.path('userId')))
      .map((model) => model.deleteMany({ userId: userObjId }).exec());

    await Promise.all([
      ...cascadeOps,
      this.userModel.deleteOne({ _id: userObjId }).exec(),
    ]);

    const secure = process.env.NODE_ENV === 'production';
    res.clearCookie(REFRESH_TOKEN_COOKIE, {
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: '/api/v1/auth',
    });
    res.clearCookie(CSRF_TOKEN_COOKIE, {
      httpOnly: false,
      sameSite: 'lax',
      secure,
      path: '/',
    });

    return { deleted: true, collectionsCleared: cascadeOps.length + 1 };
  }
}
