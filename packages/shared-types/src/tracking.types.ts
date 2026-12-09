export type TrackingStatus =
  | 'tracking_active'
  | 'outside_scheduled_hours'
  | 'paused'
  | 'idle'
  | 'companion_offline'
  | 'synchronizing'
  | 'sync_error';

export type ActivityClassification =
  | 'productive'
  | 'neutral'
  | 'distracting'
  | 'idle'
  | 'unclassified';

export type DayOfWeek =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export interface DailyScheduleWindow {
  day: DayOfWeek;
  enabled: boolean;
  /** 24-hour HH:mm format in the user's configured timezone */
  startTime: string | null;
  /** 24-hour HH:mm format in the user's configured timezone */
  endTime: string | null;
}

export interface WorkingScheduleConfig {
  timezone: string;
  idleThresholdMinutes: number;
  windows: DailyScheduleWindow[];
}
