import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AiSummariesModule } from './ai-summaries/ai-summaries.module';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { CalendarModule } from './calendar/calendar.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { GlobalHttpExceptionFilter } from './common/filters/http-exception.filter';
import { RequestLoggingInterceptor } from './common/interceptors/request-logging.interceptor';
import { ResponseTransformInterceptor } from './common/interceptors/response.interceptor';
import { databaseConfig } from './config/database.config';
import { validateEnv } from './config/env.validation';
import { DatabaseModule } from './database/database.module';
import { DesktopTrackingModule } from './desktop-tracking/desktop-tracking.module';
import { DocsModule } from './docs/docs.module';
import { GitHubModule } from './github/github.module';
import { HealthModule } from './health/health.module';
import { IdeTelemetryModule } from './ide-telemetry/ide-telemetry.module';
import { JobsModule } from './jobs/jobs.module';
import { JourneyModule } from './journey/journey.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ProductivityModule } from './productivity/productivity.module';
import { SettingsModule } from './settings/settings.module';
import { UsersModule } from './users/users.module';
import { WrappedModule } from './wrapped/wrapped.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env', '../../.env'],
      load: [databaseConfig],
      validate: validateEnv,
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 180,
      },
    ]),
    DatabaseModule,
    AuditModule,
    DocsModule,
    JobsModule,
    HealthModule,
    NotificationsModule,
    UsersModule,
    AuthModule,
    GitHubModule,
    DesktopTrackingModule,
    IdeTelemetryModule,
    CalendarModule,
    AiSummariesModule,
    ProductivityModule,
    JourneyModule,
    WrappedModule,
    SettingsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_FILTER,
      useClass: GlobalHttpExceptionFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: RequestLoggingInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseTransformInterceptor,
    },
  ],
})
export class AppModule {}
