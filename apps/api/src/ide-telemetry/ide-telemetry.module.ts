import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  ApiKey,
  ApiKeySchema,
  IdeTelemetrySegment,
  IdeTelemetrySegmentSchema,
  Project,
  ProjectSchema,
  UserPreference,
  UserPreferenceSchema,
} from '../schemas';
import { IdeTelemetryController } from './ide-telemetry.controller';
import { IdeTelemetryService } from './ide-telemetry.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: IdeTelemetrySegment.name, schema: IdeTelemetrySegmentSchema },
      { name: UserPreference.name, schema: UserPreferenceSchema },
      { name: Project.name, schema: ProjectSchema },
      { name: ApiKey.name, schema: ApiKeySchema },
    ]),
  ],
  controllers: [IdeTelemetryController],
  providers: [IdeTelemetryService],
  exports: [IdeTelemetryService],
})
export class IdeTelemetryModule {}
