import type { WorkingScheduleConfig } from '@devtrack/shared-types';
import { isWithinScheduleInTimeZone } from '@devtrack/shared-utils';

export function isWithinWorkingSchedule(
  schedule: WorkingScheduleConfig,
  now: Date = new Date(),
): boolean {
  return isWithinScheduleInTimeZone(schedule, now);
}
