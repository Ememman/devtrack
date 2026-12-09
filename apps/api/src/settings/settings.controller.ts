import { Body, Controller, Delete, Get, Patch } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { IsBoolean, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';
import { Model, Types } from 'mongoose';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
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
}

@Controller('settings')
export class SettingsController {
  constructor(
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

    const preferences = await this.prefModel.findOneAndUpdate(
      { userId: userObjId },
      { $set: prefUpdate },
      { upsert: true, new: true },
    );

    return { preferences };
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
  async deleteAccount(@CurrentUser() user: AuthenticatedUser) {
    const userObjId = new Types.ObjectId(user.userId);
    await Promise.all([
      this.sessionModel.deleteMany({ userId: userObjId }),
      this.prefModel.deleteMany({ userId: userObjId }),
      this.segmentModel.deleteMany({ userId: userObjId }),
      this.projectModel.deleteMany({ userId: userObjId }),
      this.journalModel.deleteMany({ userId: userObjId }),
      this.goalModel.deleteMany({ userId: userObjId }),
      this.userModel.deleteOne({ _id: userObjId }),
    ]);
    return { deleted: true };
  }
}
