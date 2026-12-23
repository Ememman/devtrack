export type CalendarSourceProvider = 'ics_url' | 'ics_upload';

export interface CalendarSourceRecord {
  id: string;
  name: string;
  provider: CalendarSourceProvider;
  storeTitles: boolean;
  lastSyncedAt: string | null;
  lastError: string | null;
  eventCount: number;
  createdAt: string;
}

export interface CalendarEventRecord {
  id: string;
  sourceId: string;
  startedAt: string;
  endedAt: string;
  durationMinutes: number;
  isAllDay: boolean;
  isMeeting: boolean;
  title: string | null;
}

export interface CalendarDailyBreakdown {
  date: string;
  meetingMinutes: number;
  meetingCount: number;
  deepWorkBlocks: number;
  deepWorkMinutes: number;
  productiveMinutes: number;
}

export interface CalendarSummaryResponse {
  days: number;
  optInCalendarSync: boolean;
  totalMeetingMinutes: number;
  totalMeetingCount: number;
  deepWorkBlockCount: number;
  totalDeepWorkMinutes: number;
  meetingSharePercent: number;
  fragmentationPercent: number;
  trackedProductiveMinutes: number;
  sources: CalendarSourceRecord[];
  daily: CalendarDailyBreakdown[];
  recentEvents: CalendarEventRecord[];
}
