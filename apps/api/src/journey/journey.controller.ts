import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { IsArray, IsBoolean, IsNumber, IsOptional, IsString } from 'class-validator';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JourneyService } from './journey.service';

class CreateProjectDto {
  @IsString()
  name!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  status?: 'planning' | 'in_progress' | 'on_hold' | 'completed' | 'archived';

  @IsArray()
  @IsOptional()
  repositoryIds?: string[];

  @IsArray()
  @IsOptional()
  technologies?: string[];

  @IsArray()
  @IsOptional()
  goals?: string[];

  @IsString()
  @IsOptional()
  workspaceName?: string;

  @IsArray()
  @IsOptional()
  domains?: string[];

  @IsString()
  @IsOptional()
  startDate?: string;

  @IsString()
  @IsOptional()
  deadline?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

class CreateMilestoneDto {
  @IsString()
  title!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  dueDate?: string;
}

class ToggleMilestoneDto {
  @IsBoolean()
  completed!: boolean;
}

class CreateJournalDto {
  @IsString()
  title!: string;

  @IsString()
  description!: string;

  @IsString()
  @IsOptional()
  date?: string;

  @IsString()
  @IsOptional()
  category?:
    | 'learned'
    | 'worked_on'
    | 'completed'
    | 'challenge'
    | 'problem_solved'
    | 'reflection'
    | 'goal';

  @IsArray()
  @IsOptional()
  tags?: string[];

  @IsArray()
  @IsOptional()
  technologies?: string[];

  @IsString()
  @IsOptional()
  projectId?: string;

  @IsString()
  @IsOptional()
  repositoryId?: string;

  @IsNumber()
  @IsOptional()
  timeSpentMinutes?: number;

  @IsString()
  @IsOptional()
  tomorrowsGoals?: string;
}

class AddTechnologyDto {
  @IsString()
  name!: string;

  @IsString()
  @IsOptional()
  category?: 'language' | 'framework' | 'library' | 'database' | 'tool' | 'cloud' | 'platform';
}

class CreateGoalDto {
  @IsString()
  title!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  type?: 'auto_github' | 'auto_productivity' | 'manual';

  @IsString()
  @IsOptional()
  metricKey?: string;

  @IsNumber()
  targetValue!: number;

  @IsNumber()
  @IsOptional()
  currentValue?: number;

  @IsString()
  @IsOptional()
  unit?: string;

  @IsString()
  @IsOptional()
  deadline?: string;
}

@Controller()
export class JourneyController {
  constructor(private readonly journeyService: JourneyService) {}

  @Get('projects')
  listProjects(@CurrentUser() user: AuthenticatedUser) {
    return this.journeyService.listProjects(user.userId);
  }

  @Post('projects')
  createProject(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateProjectDto) {
    return this.journeyService.createProject(user.userId, dto);
  }

  @Patch('projects/:id')
  updateProject(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: Record<string, unknown>,
  ) {
    return this.journeyService.updateProject(user.userId, id, dto);
  }

  @Delete('projects/:id')
  deleteProject(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.journeyService.deleteProject(user.userId, id);
  }

  @Post('projects/:id/milestones')
  addMilestone(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') projectId: string,
    @Body() dto: CreateMilestoneDto,
  ) {
    return this.journeyService.addMilestone(user.userId, projectId, dto);
  }

  @Patch('milestones/:id')
  toggleMilestone(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: ToggleMilestoneDto,
  ) {
    return this.journeyService.toggleMilestone(user.userId, id, dto.completed);
  }

  @Get('journal')
  listJournal(
    @CurrentUser() user: AuthenticatedUser,
    @Query('search') search?: string,
    @Query('category') category?: string,
    @Query('tag') tag?: string,
  ) {
    return this.journeyService.listJournal(user.userId, { search, category, tag });
  }

  @Post('journal')
  createJournal(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateJournalDto) {
    return this.journeyService.createJournal(user.userId, dto);
  }

  @Patch('journal/:id')
  updateJournal(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: Record<string, unknown>,
  ) {
    return this.journeyService.updateJournal(user.userId, id, dto);
  }

  @Delete('journal/:id')
  deleteJournal(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.journeyService.deleteJournal(user.userId, id);
  }

  @Get('technologies')
  listTechnologies(@CurrentUser() user: AuthenticatedUser) {
    return this.journeyService.listTechnologies(user.userId);
  }

  @Post('technologies')
  addTechnology(@CurrentUser() user: AuthenticatedUser, @Body() dto: AddTechnologyDto) {
    return this.journeyService.addTechnology(user.userId, dto);
  }

  @Get('goals')
  listGoals(@CurrentUser() user: AuthenticatedUser) {
    return this.journeyService.listGoals(user.userId);
  }

  @Post('goals')
  createGoal(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateGoalDto) {
    return this.journeyService.createGoal(user.userId, dto);
  }

  @Patch('goals/:id')
  updateGoal(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: Record<string, unknown>,
  ) {
    return this.journeyService.updateGoal(user.userId, id, dto);
  }

  @Delete('goals/:id')
  deleteGoal(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.journeyService.deleteGoal(user.userId, id);
  }

  @Get('achievements')
  listAchievements(@CurrentUser() user: AuthenticatedUser) {
    return this.journeyService.evaluateAndListAchievements(user.userId);
  }
}
