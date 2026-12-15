import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { User } from './user.schema';

// --- projects ---
export type ProjectDocument = HydratedDocument<Project>;

@Schema({ collection: 'projects', timestamps: true })
export class Project {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  name!: string;

  @Prop()
  description?: string;

  @Prop({
    type: String,
    enum: ['planning', 'in_progress', 'on_hold', 'completed', 'archived'],
    default: 'planning',
  })
  status!: 'planning' | 'in_progress' | 'on_hold' | 'completed' | 'archived';

  @Prop({ type: [String], default: [] })
  repositoryIds!: string[];

  @Prop({ type: [String], default: [] })
  technologies!: string[];

  @Prop({ type: [String], default: [] })
  goals!: string[];

  @Prop()
  workspaceName?: string;

  @Prop({ type: [String], default: [] })
  domains!: string[];

  @Prop({ type: Date, default: null })
  startDate!: Date | null;

  @Prop({ type: Date, default: null })
  deadline!: Date | null;

  @Prop({ default: 0 })
  progressPercentage!: number;

  @Prop()
  notes?: string;

  createdAt!: Date;
  updatedAt!: Date;
}
export const ProjectSchema = SchemaFactory.createForClass(Project);
ProjectSchema.index({ userId: 1, createdAt: -1 });

// --- projectmilestones ---
export type ProjectMilestoneDocument = HydratedDocument<ProjectMilestone>;

@Schema({ collection: 'projectmilestones', timestamps: true })
export class ProjectMilestone {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: Project.name, required: true, index: true })
  projectId!: Types.ObjectId;

  @Prop({ required: true })
  title!: string;

  @Prop()
  description?: string;

  @Prop({ type: Date, default: null })
  dueDate!: Date | null;

  @Prop({ default: false })
  completed!: boolean;

  @Prop({ type: Date, default: null })
  completedAt!: Date | null;
}
export const ProjectMilestoneSchema = SchemaFactory.createForClass(ProjectMilestone);

// --- journalentries ---
export type JournalEntryDocument = HydratedDocument<JournalEntry>;

@Schema({ collection: 'journalentries', timestamps: true })
export class JournalEntry {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  title!: string;

  @Prop({ required: true })
  description!: string;

  @Prop({ required: true, index: true })
  date!: Date;

  @Prop({
    type: String,
    enum: [
      'learned',
      'worked_on',
      'completed',
      'challenge',
      'problem_solved',
      'reflection',
      'goal',
    ],
    default: 'worked_on',
  })
  category!:
    | 'learned'
    | 'worked_on'
    | 'completed'
    | 'challenge'
    | 'problem_solved'
    | 'reflection'
    | 'goal';

  @Prop({ type: [String], default: [] })
  tags!: string[];

  @Prop({ type: [String], default: [] })
  technologies!: string[];

  @Prop({ type: Types.ObjectId, required: false })
  projectId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: false })
  repositoryId?: Types.ObjectId;

  @Prop({ type: Number, default: null })
  timeSpentMinutes!: number | null;

  @Prop()
  tomorrowsGoals?: string;

  createdAt!: Date;
  updatedAt!: Date;
}
export const JournalEntrySchema = SchemaFactory.createForClass(JournalEntry);
JournalEntrySchema.index({ userId: 1, date: -1 });
JournalEntrySchema.index({ userId: 1, category: 1, date: -1 });

// --- technologies ---
export type TechnologyDocument = HydratedDocument<Technology>;

@Schema({ collection: 'technologies', timestamps: true })
export class Technology {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  name!: string;

  @Prop({
    type: String,
    enum: ['language', 'framework', 'library', 'database', 'tool', 'cloud', 'platform'],
    default: 'tool',
  })
  category!: 'language' | 'framework' | 'library' | 'database' | 'tool' | 'cloud' | 'platform';

  @Prop({ type: String, enum: ['github', 'manual'], default: 'manual' })
  source!: 'github' | 'manual';

  @Prop({ default: 1 })
  usageCount!: number;

  @Prop({ required: true })
  firstSeenAt!: Date;

  @Prop({ required: true })
  lastUsedAt!: Date;
}
export const TechnologySchema = SchemaFactory.createForClass(Technology);
TechnologySchema.index({ userId: 1, name: 1 }, { unique: true });

// --- goals ---
export type GoalDocument = HydratedDocument<Goal>;

@Schema({ collection: 'goals', timestamps: true })
export class Goal {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  title!: string;

  @Prop()
  description?: string;

  @Prop({
    type: String,
    enum: ['auto_github', 'auto_productivity', 'manual'],
    default: 'manual',
  })
  type!: 'auto_github' | 'auto_productivity' | 'manual';

  @Prop()
  metricKey?: string;

  @Prop({ required: true, default: 1 })
  targetValue!: number;

  @Prop({ required: true, default: 0 })
  currentValue!: number;

  @Prop({ default: 'items' })
  unit!: string;

  @Prop({ type: String, enum: ['active', 'completed', 'paused'], default: 'active' })
  status!: 'active' | 'completed' | 'paused';

  @Prop({ type: Date, default: null })
  deadline!: Date | null;

  createdAt!: Date;
  updatedAt!: Date;
}
export const GoalSchema = SchemaFactory.createForClass(Goal);
GoalSchema.index({ userId: 1, createdAt: -1 });

// --- achievements ---
export type AchievementDocument = HydratedDocument<Achievement>;

@Schema({ collection: 'achievements', timestamps: true })
export class Achievement {
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  @Prop({ required: true })
  code!: string;

  @Prop({ required: true })
  title!: string;

  @Prop({ required: true })
  description!: string;

  @Prop({ type: String, enum: ['github', 'productivity', 'journey'], required: true })
  category!: 'github' | 'productivity' | 'journey';

  @Prop({ required: true })
  unlockedAt!: Date;
}
export const AchievementSchema = SchemaFactory.createForClass(Achievement);
AchievementSchema.index({ userId: 1, code: 1 }, { unique: true });
