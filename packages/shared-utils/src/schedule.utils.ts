import type { WorkingScheduleConfig } from '@devtrack/shared-types';

export const DEFAULT_TIMEZONE = 'Asia/Manila';
export const DEFAULT_IDLE_THRESHOLD_MINUTES = 5;

/**
 * Default DevTrack desktop monitoring schedule (Philippine Standard Time).
 * Applies ONLY to desktop and browser activity tracking.
 * GitHub activity tracking always operates 24/7 independently.
 */
export const DEFAULT_WORKING_SCHEDULE: WorkingScheduleConfig = {
  timezone: DEFAULT_TIMEZONE,
  idleThresholdMinutes: DEFAULT_IDLE_THRESHOLD_MINUTES,
  windows: [
    { day: 'monday', enabled: true, startTime: '08:00', endTime: '17:00' },
    { day: 'tuesday', enabled: true, startTime: '09:00', endTime: '18:00' },
    { day: 'wednesday', enabled: true, startTime: '09:00', endTime: '18:00' },
    { day: 'thursday', enabled: true, startTime: '09:00', endTime: '18:00' },
    { day: 'friday', enabled: true, startTime: '09:00', endTime: '18:00' },
    { day: 'saturday', enabled: false, startTime: null, endTime: null },
    { day: 'sunday', enabled: false, startTime: null, endTime: null },
  ],
};
