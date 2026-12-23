import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  CalendarEvent,
  CalendarEventSchema,
  CalendarSource,
  CalendarSourceSchema,
  DailyProductivityRollup,
  DailyProductivityRollupSchema,
  UserPreference,
  UserPreferenceSchema,
} from '../schemas';
import { CalendarController } from './calendar.controller';
import { CalendarService } from './calendar.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CalendarSource.name, schema: CalendarSourceSchema },
      { name: CalendarEvent.name, schema: CalendarEventSchema },
      { name: UserPreference.name, schema: UserPreferenceSchema },
      { name: DailyProductivityRollup.name, schema: DailyProductivityRollupSchema },
    ]),
  ],
  controllers: [CalendarController],
  providers: [CalendarService],
  exports: [CalendarService],
})
export class CalendarModule {}
