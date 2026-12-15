import type { WorkingScheduleConfig } from '@devtrack/shared-types';
import { isWithinScheduleInTimeZone } from '@devtrack/shared-utils';

/**
 * Evaluates whether `now` falls inside the user's configured working schedule
 * using the shared DST-safe IANA timezone helper.
 */
export function isWithinWorkingSchedule(
  schedule: WorkingScheduleConfig,
  now: Date = new Date(),
): boolean {
  return isWithinScheduleInTimeZone(schedule, now);
}
