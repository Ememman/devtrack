import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import type {
  CalendarSourceRecord,
  CalendarSummaryResponse,
} from '@devtrack/shared-types';
import { DEFAULT_WORKING_SCHEDULE } from '@devtrack/shared-utils';
import { Model, Types } from 'mongoose';
import {
  buildEncryptionKeyring,
  decryptSecretVersioned,
  encryptSecretVersioned,
  type EncryptionKeyring,
} from '../common/crypto.util';
import {
  CalendarEvent,
  CalendarEventDocument,
  CalendarSource,
  CalendarSourceDocument,
  DailyProductivityRollup,
  DailyProductivityRollupDocument,
  UserPreference,
  UserPreferenceDocument,
} from '../schemas';
import { computeCalendarSummary } from './calendar-metrics.util';
import { parseIcsEvents, validateSafeIcsUrl } from './ics-parser.util';

const MAX_ICS_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECT_HOPS = 3;

@Injectable()
export class CalendarService {
  constructor(
    @InjectModel(CalendarSource.name)
    private readonly sourceModel: Model<CalendarSourceDocument>,
    @InjectModel(CalendarEvent.name)
    private readonly eventModel: Model<CalendarEventDocument>,
    @InjectModel(UserPreference.name)
    private readonly prefModel: Model<UserPreferenceDocument>,
    @InjectModel(DailyProductivityRollup.name)
    private readonly rollupModel: Model<DailyProductivityRollupDocument>,
    private readonly configService: ConfigService,
  ) {}

  private getKeyring(): EncryptionKeyring {
    const activeKey =
      this.configService.get<string>('ENCRYPTION_KEY') ??
      process.env.ENCRYPTION_KEY ??
      'devtrack-default-calendar-key';
    const activeKid =
      this.configService.get<string>('ENCRYPTION_KEY_ID') ??
      process.env.ENCRYPTION_KEY_ID ??
      'k1';
    const previousRaw =
      this.configService.get<string>('ENCRYPTION_PREVIOUS_KEYS') ??
      process.env.ENCRYPTION_PREVIOUS_KEYS;
    return buildEncryptionKeyring(activeKey, activeKid, previousRaw);
  }

  private async assertOptIn(userId: string): Promise<UserPreferenceDocument | null> {
    const pref = await this.prefModel
      .findOne({ userId: new Types.ObjectId(userId) })
      .exec();
    if (!pref?.optInCalendarSync) {
      throw new ForbiddenException(
        'Calendar integration is opt-in. Enable Calendar Sync in Privacy Center before connecting a calendar.',
      );
    }
    return pref;
  }

  async fetchSafeIcs(
    rawUrl: string,
    fetchFn: typeof fetch = fetch,
  ): Promise<string> {
    let currentUrl = validateSafeIcsUrl(rawUrl).toString();

    for (let hop = 0; hop <= MAX_REDIRECT_HOPS; hop += 1) {
      const res = await fetchFn(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          Accept: 'text/calendar, text/plain;q=0.9',
          'User-Agent': 'DevTrack-CalendarSync/1.0',
        },
        signal: AbortSignal.timeout(10_000),
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location');
        if (!location || hop === MAX_REDIRECT_HOPS) {
          throw new BadRequestException('Calendar feed redirect could not be followed');
        }
        const resolved = new URL(location, currentUrl).toString();
        currentUrl = validateSafeIcsUrl(resolved).toString();
        continue;
      }

      if (!res.ok) {
        throw new BadRequestException(`Calendar feed returned HTTP ${res.status}`);
      }

      const contentLength = Number(res.headers.get('content-length') ?? 0);
      if (contentLength > MAX_ICS_BYTES) {
        throw new BadRequestException('Calendar feed exceeds the 2 MB size limit');
      }

      const text = await res.text();
      if (Buffer.byteLength(text, 'utf8') > MAX_ICS_BYTES) {
        throw new BadRequestException('Calendar feed exceeds the 2 MB size limit');
      }
      if (!text.includes('BEGIN:VCALENDAR')) {
        throw new BadRequestException('Response is not a valid iCalendar (.ics) file');
      }
      return text;
    }

    throw new BadRequestException('Calendar feed fetch exceeded redirect limit');
  }

  async listSources(userId: string): Promise<CalendarSourceRecord[]> {
    const userObjId = new Types.ObjectId(userId);
    const sources = await this.sourceModel
      .find({ userId: userObjId })
      .sort({ createdAt: -1 })
      .lean()
      .exec();

    const results: CalendarSourceRecord[] = [];
    for (const src of sources) {
      const count = await this.eventModel.countDocuments({
        userId: userObjId,
        sourceId: src._id,
      });
      results.push({
        id: src._id.toString(),
        name: src.name,
        provider: src.provider,
        storeTitles: Boolean(src.storeTitles),
        lastSyncedAt: src.lastSyncedAt ? new Date(src.lastSyncedAt).toISOString() : null,
        lastError: src.lastError ?? null,
        eventCount: count,
        createdAt: new Date(src.createdAt).toISOString(),
      });
    }
    return results;
  }

  async addIcsUrlSource(
    userId: string,
    body: { name: string; feedUrl: string; storeTitles?: boolean },
    fetchFn: typeof fetch = fetch,
  ): Promise<{ source: CalendarSourceRecord; importedCount: number }> {
    await this.assertOptIn(userId);
    const name = body.name?.trim();
    if (!name || name.length > 80) {
      throw new BadRequestException('Calendar name is required (max 80 chars)');
    }

    let safeUrl: URL;
    try {
      safeUrl = validateSafeIcsUrl(body.feedUrl);
    } catch (err) {
      throw new BadRequestException((err as Error).message);
    }

    const icsText = await this.fetchSafeIcs(safeUrl.toString(), fetchFn);
    const encryptedUrl = encryptSecretVersioned(safeUrl.toString(), this.getKeyring());
    const userObjId = new Types.ObjectId(userId);
    const storeTitles = Boolean(body.storeTitles);

    const created = await this.sourceModel.create({
      userId: userObjId,
      name,
      provider: 'ics_url',
      feedUrlEncrypted: encryptedUrl,
      storeTitles,
      lastSyncedAt: new Date(),
      lastError: null,
    });

    const importedCount = await this.ingestIcsForSource(
      userObjId,
      created._id,
      icsText,
      storeTitles,
    );

    return {
      source: {
        id: created._id.toString(),
        name: created.name,
        provider: created.provider,
        storeTitles: created.storeTitles,
        lastSyncedAt: created.lastSyncedAt?.toISOString() ?? null,
        lastError: null,
        eventCount: importedCount,
        createdAt: created.createdAt.toISOString(),
      },
      importedCount,
    };
  }

  async importIcsText(
    userId: string,
    body: { name: string; icsContent: string; storeTitles?: boolean },
  ): Promise<{ source: CalendarSourceRecord; importedCount: number }> {
    await this.assertOptIn(userId);
    const name = body.name?.trim();
    if (!name || name.length > 80) {
      throw new BadRequestException('Calendar name is required (max 80 chars)');
    }
    const content = body.icsContent ?? '';
    if (!content.includes('BEGIN:VCALENDAR')) {
      throw new BadRequestException('Uploaded content is not a valid iCalendar (.ics) file');
    }
    if (Buffer.byteLength(content, 'utf8') > MAX_ICS_BYTES) {
      throw new BadRequestException('ICS content exceeds the 2 MB limit');
    }

    const userObjId = new Types.ObjectId(userId);
    const storeTitles = Boolean(body.storeTitles);
    const created = await this.sourceModel.create({
      userId: userObjId,
      name,
      provider: 'ics_upload',
      feedUrlEncrypted: null,
      storeTitles,
      lastSyncedAt: new Date(),
      lastError: null,
    });

    const importedCount = await this.ingestIcsForSource(
      userObjId,
      created._id,
      content,
      storeTitles,
    );

    return {
      source: {
        id: created._id.toString(),
        name: created.name,
        provider: created.provider,
        storeTitles: created.storeTitles,
        lastSyncedAt: created.lastSyncedAt?.toISOString() ?? null,
        lastError: null,
        eventCount: importedCount,
        createdAt: created.createdAt.toISOString(),
      },
      importedCount,
    };
  }

  async syncSource(
    userId: string,
    sourceId: string,
    fetchFn: typeof fetch = fetch,
  ): Promise<{ importedCount: number; syncedAt: string }> {
    await this.assertOptIn(userId);
    if (!Types.ObjectId.isValid(sourceId)) {
      throw new NotFoundException('Calendar source not found');
    }

    const userObjId = new Types.ObjectId(userId);
    const source = await this.sourceModel
      .findOne({ _id: new Types.ObjectId(sourceId), userId: userObjId })
      .select('+feedUrlEncrypted')
      .exec();

    if (!source) {
      throw new NotFoundException('Calendar source not found');
    }
    if (source.provider !== 'ics_url' || !source.feedUrlEncrypted) {
      throw new BadRequestException('Uploaded .ics snapshots cannot be remote-synced');
    }

    try {
      const keyring = this.getKeyring();
      const { plaintext, needsReencrypt } = decryptSecretVersioned(
        source.feedUrlEncrypted,
        keyring,
      );
      const icsText = await this.fetchSafeIcs(plaintext, fetchFn);
      const importedCount = await this.ingestIcsForSource(
        userObjId,
        source._id,
        icsText,
        Boolean(source.storeTitles),
      );
      const now = new Date();
      source.lastSyncedAt = now;
      source.lastError = null;
      if (needsReencrypt) {
        source.feedUrlEncrypted = encryptSecretVersioned(plaintext, keyring);
      }
      await source.save();
      return { importedCount, syncedAt: now.toISOString() };
    } catch (err) {
      source.lastError = ((err as Error).message || 'Sync failed').slice(0, 240);
      await source.save();
      throw err;
    }
  }

  async deleteSource(userId: string, sourceId: string): Promise<{ deleted: true }> {
    if (!Types.ObjectId.isValid(sourceId)) {
      throw new NotFoundException('Calendar source not found');
    }
    const userObjId = new Types.ObjectId(userId);
    const srcObjId = new Types.ObjectId(sourceId);
    const removed = await this.sourceModel
      .findOneAndDelete({ _id: srcObjId, userId: userObjId })
      .exec();
    if (!removed) {
      throw new NotFoundException('Calendar source not found');
    }
    await this.eventModel.deleteMany({ userId: userObjId, sourceId: srcObjId }).exec();
    return { deleted: true };
  }

  private async ingestIcsForSource(
    userObjId: Types.ObjectId,
    sourceObjId: Types.ObjectId,
    icsText: string,
    storeTitles: boolean,
  ): Promise<number> {
    const parsed = parseIcsEvents(icsText, { storeTitles });
    if (parsed.length === 0) return 0;

    let count = 0;
    for (const ev of parsed) {
      await this.eventModel
        .updateOne(
          {
            userId: userObjId,
            sourceId: sourceObjId,
            externalUid: ev.externalUid,
          },
          {
            $set: {
              startedAt: ev.startedAt,
              endedAt: ev.endedAt,
              durationMinutes: ev.durationMinutes,
              isAllDay: ev.isAllDay,
              isMeeting: ev.isMeeting,
              title: ev.title,
            },
          },
          { upsert: true },
        )
        .exec();
      count += 1;
    }
    return count;
  }

  async getSummary(userId: string, days = 14): Promise<CalendarSummaryResponse> {
    const clampedDays = Math.min(90, Math.max(7, Number(days) || 14));
    const userObjId = new Types.ObjectId(userId);
    const now = new Date();
    const since = new Date(now.getTime() - (clampedDays + 1) * 86_400_000);
    const until = new Date(now.getTime() + 86_400_000);

    const [pref, sources, events, rollups] = await Promise.all([
      this.prefModel.findOne({ userId: userObjId }).lean().exec(),
      this.listSources(userId),
      this.eventModel
        .find({
          userId: userObjId,
          startedAt: { $gte: since, $lte: until },
        })
        .sort({ startedAt: -1 })
        .limit(2000)
        .lean()
        .exec(),
      this.rollupModel
        .find({ userId: userObjId })
        .sort({ dateKey: -1 })
        .limit(clampedDays + 2)
        .lean()
        .exec(),
    ]);

    return computeCalendarSummary({
      days: clampedDays,
      now,
      timeZone: pref?.timezone || DEFAULT_WORKING_SCHEDULE.timezone,
      optInCalendarSync: Boolean(pref?.optInCalendarSync),
      workingSchedule: pref?.workingSchedule ?? DEFAULT_WORKING_SCHEDULE.windows,
      sources,
      events: events.map((ev) => ({
        id: ev._id.toString(),
        sourceId: ev.sourceId.toString(),
        startedAt: new Date(ev.startedAt),
        endedAt: new Date(ev.endedAt),
        durationMinutes: ev.durationMinutes,
        isAllDay: Boolean(ev.isAllDay),
        isMeeting: Boolean(ev.isMeeting),
        title: ev.title ?? null,
      })),
      rollups: rollups.map((r) => ({
        date: r.dateKey,
        productiveSeconds: r.productiveSeconds ?? 0,
      })),
    });
  }
}
