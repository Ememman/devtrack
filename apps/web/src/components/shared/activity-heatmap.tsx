'use client';

import {
  ArrowUpRightFromSquare,
  Bug,
  CodeCommitHorizontal,
  CodePullRequest,
  Lock,
  Xmark,
} from '@gravity-ui/icons';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { Badge } from '@/components/ui/badge';
import { useTheme } from '@/providers/theme-provider';
import { devtrackService } from '@/services/devtrack.service';

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

/** Official GitHub contribution graph 5-tier color scale (Dark & Light) */
const GITHUB_DARK_COLORS = ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'];
const GITHUB_LIGHT_COLORS = ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'];

interface YearCalendar {
  total: number;
  days: Record<string, { count: number; level: number }>;
}

interface ActivityHeatmapProps {
  data: Record<string, number>;
  contributionsByYear?: Record<string, YearCalendar>;
  contributionYears?: number[];
  githubJoinedAt?: string | null;
}

interface DayCell {
  key: string;
  label: string;
  count: number;
  level: number;
  isEmpty?: boolean;
}

export function ActivityHeatmap({
  data,
  contributionsByYear = {},
  contributionYears = [],
  githubJoinedAt,
}: ActivityHeatmapProps) {
  const { resolvedTheme } = useTheme();
  const [selectedYear, setSelectedYear] = useState<string>('last');
  const [hoveredCell, setHoveredCell] = useState<DayCell | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const palette = resolvedTheme === 'dark' ? GITHUB_DARK_COLORS : GITHUB_LIGHT_COLORS;

  const yearOptions = useMemo(() => {
    const opts = [{ value: 'last', label: 'Last 12 Months' }];
    const currentYear = new Date().getFullYear();
    const years =
      contributionYears.length > 0
        ? [...contributionYears].sort((a, b) => b - a)
        : [currentYear];
    for (const yr of years) {
      opts.push({ value: String(yr), label: String(yr) });
    }
    return opts;
  }, [contributionYears]);

  const { weeks, monthLabels, totalInView } = useMemo(() => {
    const yearData = contributionsByYear[selectedYear];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let rangeStart: Date;
    let rangeEnd: Date;

    if (selectedYear === 'last') {
      rangeEnd = new Date(today);
      rangeStart = new Date(today);
      rangeStart.setDate(today.getDate() - 364);
    } else {
      const yr = Number(selectedYear);
      rangeStart = new Date(yr, 0, 1);
      const dec31 = new Date(yr, 11, 31);
      rangeEnd = dec31 > today ? new Date(today) : dec31;
    }

    // Align to Sunday start so rows strictly match Sun..Sat
    const start = new Date(rangeStart);
    start.setDate(rangeStart.getDate() - rangeStart.getDay());

    // Compute fallback quartile max when GitHub GraphQL levels aren't yet synced
    const fallbackCounts = Object.values(data).filter((n) => n > 0);
    const maxFallback = Math.max(1, ...fallbackCounts);

    const weekCols: DayCell[][] = [];
    const labels: Array<{ weekIndex: number; label: string }> = [];
    let sum = 0;
    let lastLabeledMonth = -1;

    const cursor = new Date(start);
    let weekIdx = 0;

    while (cursor <= rangeEnd) {
      const col: DayCell[] = [];
      let monthForCol = -1;

      for (let dow = 0; dow < 7; dow++) {
        if (cursor < rangeStart || cursor > rangeEnd) {
          col.push({
            key: `empty-${weekIdx}-${dow}`,
            label: '',
            count: 0,
            level: 0,
            isEmpty: true,
          });
        } else {
          const y = cursor.getFullYear();
          const m = cursor.getMonth();
          const d = cursor.getDate();
          const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

          let count = 0;
          let level = 0;

          if (yearData) {
            const entry = yearData.days[key];
            count = entry?.count ?? 0;
            level = entry?.level ?? 0;
          } else {
            count = data[key] ?? 0;
            if (count > 0) {
              const ratio = count / maxFallback;
              level = ratio <= 0.25 ? 1 : ratio <= 0.5 ? 2 : ratio <= 0.75 ? 3 : 4;
            }
          }

          sum += count;

          if (d <= 7 && monthForCol === -1) {
            monthForCol = m;
          } else if (weekIdx === 0 && dow === 0) {
            monthForCol = m;
          }

          col.push({
            key,
            label: cursor.toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            }),
            count,
            level,
          });
        }
        cursor.setDate(cursor.getDate() + 1);
      }

      if (monthForCol !== -1 && monthForCol !== lastLabeledMonth) {
        labels.push({ weekIndex: weekIdx, label: SHORT_MONTHS[monthForCol] });
        lastLabeledMonth = monthForCol;
      }

      weekCols.push(col);
      weekIdx++;
    }

    return {
      weeks: weekCols,
      monthLabels: labels,
      totalInView: yearData ? yearData.total : sum,
    };
  }, [data, contributionsByYear, selectedYear]);

  const monthByWeek = useMemo(() => {
    const map = new Map<number, string>();
    for (const ml of monthLabels) {
      map.set(ml.weekIndex, ml.label);
    }
    return map;
  }, [monthLabels]);

  const { data: dayDetail, isLoading: dayLoading } = useQuery({
    queryKey: ['github', 'contributions', 'day', selectedDate],
    queryFn: () => devtrackService.getDayContributions(selectedDate!),
    enabled: Boolean(selectedDate),
  });

  const joinedLabel = useMemo(() => {
    if (!githubJoinedAt) return null;
    const d = new Date(githubJoinedAt);
    return `Joined GitHub ${SHORT_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  }, [githubJoinedAt]);

  return (
    <div className="space-y-3">
      {/* Top Bar: Total count + Joined Date + Year Jumper */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground">
            <strong className="text-foreground">{totalInView.toLocaleString()}</strong>{' '}
            contributions {selectedYear === 'last' ? 'in the last 12 months' : `in ${selectedYear}`}
          </span>
          {joinedLabel ? (
            <Badge variant="outline" className="text-[10px]">
              {joinedLabel}
            </Badge>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {yearOptions.map((opt) => {
            const active = selectedYear === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setSelectedYear(opt.value);
                  setSelectedDate(null);
                }}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-primary text-primary-foreground shadow-[0_4px_14px_-2px_rgba(255,113,51,0.55)]'
                    : 'border border-border bg-elevated/60 text-muted-foreground hover:border-primary/50 hover:text-foreground'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Hover Pill Bar (fixed height so grid never shifts, matching crisp pill tooltip aesthetic) */}
      <div className="flex h-7 items-center justify-between text-xs">
        <AnimatePresence mode="wait">
          {hoveredCell ? (
            <motion.div
              key={hoveredCell.key}
              initial={{ opacity: 0, y: 4, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 2, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 460, damping: 30 }}
              className="inline-flex items-center gap-2 rounded-full bg-foreground px-3 py-1 text-[11px] font-semibold text-background shadow-md"
            >
              <span
                className="h-2.5 w-2.5 rounded-[3px]"
                style={{ backgroundColor: palette[hoveredCell.level] }}
              />
              <span>
                {hoveredCell.count === 0
                  ? 'No contributions'
                  : `${hoveredCell.count} contribution${hoveredCell.count === 1 ? '' : 's'}`}{' '}
                on {hoveredCell.label}
              </span>
            </motion.div>
          ) : (
            <span className="text-[11px] text-muted-foreground">
              Hover a square for details · Click any day to inspect public activity
            </span>
          )}
        </AnimatePresence>
      </div>

      {/* Contribution Grid */}
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex flex-col gap-1">
          {/* Month labels row */}
          <div className="flex items-center pl-7">
            <div className="flex gap-1">
              {weeks.map((_, wIdx) => (
                <div
                  key={`month-${wIdx}`}
                  className="w-3 overflow-visible text-[10px] font-medium text-muted-foreground"
                >
                  {monthByWeek.get(wIdx) ?? ''}
                </div>
              ))}
            </div>
          </div>

          {/* Weekday labels + 7-row contribution grid */}
          <div className="flex gap-1.5">
            <div className="grid w-5 grid-rows-7 gap-1 text-right text-[9px] leading-3 text-muted-foreground">
              <span />
              <span>Mon</span>
              <span />
              <span>Wed</span>
              <span />
              <span>Fri</span>
              <span />
            </div>

            <div className="flex gap-1">
              {weeks.map((col, wIdx) => (
                <div key={`week-${wIdx}`} className="grid grid-rows-7 gap-1">
                  {col.map((cell) =>
                    cell.isEmpty ? (
                      <div key={cell.key} className="h-3 w-3" />
                    ) : (
                      <button
                        key={cell.key}
                        type="button"
                        onMouseEnter={() => setHoveredCell(cell)}
                        onMouseLeave={() => setHoveredCell(null)}
                        onFocus={() => setHoveredCell(cell)}
                        onBlur={() => setHoveredCell(null)}
                        onClick={() =>
                          setSelectedDate((prev) =>
                            prev === cell.key ? null : cell.key,
                          )
                        }
                        aria-label={`${cell.count} contributions on ${cell.label}`}
                        style={{ backgroundColor: palette[cell.level] }}
                        className={`h-3 w-3 cursor-pointer rounded-[3px] border transition-transform hover:scale-125 ${
                          selectedDate === cell.key
                            ? 'scale-125 border-primary ring-2 ring-primary/60'
                            : 'border-black/15 dark:border-white/5'
                        }`}
                      />
                    ),
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Official GitHub Legend */}
      <div className="flex items-center justify-end gap-1.5 text-[11px] text-muted-foreground">
        <span>Less</span>
        {palette.map((hex, idx) => (
          <span
            key={idx}
            style={{ backgroundColor: hex }}
            className="h-3 w-3 rounded-[2px] border border-black/15 dark:border-white/5"
          />
        ))}
        <span>More</span>
      </div>

      {/* Click-to-Inspect Day Contribution Drawer (Public details + Locked Private key) */}
      <AnimatePresence>
        {selectedDate ? (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="rounded-xl border border-primary/35 bg-elevated/60 p-4"
          >
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-primary/20 pb-2.5">
              <div>
                <p className="text-xs font-semibold text-foreground">
                  Activity on{' '}
                  {new Date(`${selectedDate}T00:00:00`).toLocaleDateString(undefined, {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </p>
                {dayDetail ? (
                  <p className="text-[11px] text-muted-foreground">
                    {dayDetail.totalContributions} total contribution
                    {dayDetail.totalContributions === 1 ? '' : 's'}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="cursor-pointer rounded-lg p-1 text-muted-foreground hover:bg-card hover:text-foreground"
                aria-label="Close day details"
              >
                <Xmark className="h-4 w-4" />
              </button>
            </div>

            {dayLoading ? (
              <LoadingSkeleton className="h-16" />
            ) : !dayDetail ||
              (dayDetail.publicActivities.length === 0 && dayDetail.privateCount === 0) ? (
              <p className="py-3 text-center text-xs text-muted-foreground">
                No recorded GitHub activity on this day.
              </p>
            ) : (
              <div className="space-y-2.5 text-xs">
                {/* Public Activities */}
                {dayDetail.publicActivities.map((act) => (
                  <div
                    key={act.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {act.type === 'commit' ? (
                        <CodeCommitHorizontal className="h-3.5 w-3.5 shrink-0 text-primary" />
                      ) : act.type === 'pull_request' ? (
                        <CodePullRequest className="h-3.5 w-3.5 shrink-0 text-[color:var(--activity-background)]" />
                      ) : (
                        <Bug className="h-3.5 w-3.5 shrink-0 text-[color:var(--success)]" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">
                          {act.title}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {act.repositoryName}
                          {act.badge ? ` · ${act.badge}` : ''}
                        </p>
                      </div>
                    </div>
                    <a
                      href={act.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                    >
                      GitHub <ArrowUpRightFromSquare className="h-3 w-3" />
                    </a>
                  </div>
                ))}

                {/* Private Activities — Locked Key Privacy Mask */}
                {dayDetail.privateCount > 0 ? (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-[color:var(--warning)]/35 bg-[color:var(--warning)]/10 px-3 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[color:var(--warning)]/20 text-[color:var(--warning)]">
                        <Lock className="h-3.5 w-3.5" />
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">
                          {dayDetail.privateCount} private contribution
                          {dayDetail.privateCount === 1 ? '' : 's'}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Locked — private repository names and commit messages are hidden for privacy.
                        </p>
                      </div>
                    </div>
                    <Badge variant="idle">Private</Badge>
                  </div>
                ) : null}
              </div>
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
