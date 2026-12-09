'use client';

import { useMemo, useState } from 'react';

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

interface ActivityHeatmapProps {
  data: Record<string, number>;
  defaultRange?: '90d' | '365d';
}

interface DayCell {
  key: string;
  label: string;
  count: number;
  month: number;
  isEmpty?: boolean;
}

export function ActivityHeatmap({
  data,
  defaultRange = '365d',
}: ActivityHeatmapProps) {
  const [range, setRange] = useState<'90d' | '365d'>(defaultRange);
  const totalDays = range === '365d' ? 364 : 91;

  const { weeks, monthLabels, totalInRange } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Align start date to Sunday so rows strictly match Sun..Sat
    const rawStart = new Date(today);
    rawStart.setDate(today.getDate() - (totalDays - 1));
    const start = new Date(rawStart);
    start.setDate(rawStart.getDate() - rawStart.getDay());

    const weekCols: DayCell[][] = [];
    const labels: Array<{ weekIndex: number; label: string }> = [];
    let sum = 0;
    let lastLabeledMonth = -1;

    const cursor = new Date(start);
    let weekIdx = 0;

    while (cursor <= today) {
      const col: DayCell[] = [];
      let monthForCol = -1;

      for (let dow = 0; dow < 7; dow++) {
        if (cursor > today) {
          col.push({
            key: `empty-${weekIdx}-${dow}`,
            label: '',
            count: 0,
            month: -1,
            isEmpty: true,
          });
        } else {
          const y = cursor.getFullYear();
          const m = cursor.getMonth();
          const d = cursor.getDate();
          const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          const count = data[key] ?? 0;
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
            month: m,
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

    return { weeks: weekCols, monthLabels: labels, totalInRange: sum };
  }, [data, totalDays]);

  const monthByWeek = useMemo(() => {
    const map = new Map<number, string>();
    for (const ml of monthLabels) {
      map.set(ml.weekIndex, ml.label);
    }
    return map;
  }, [monthLabels]);

  const getCellStyle = (count: number): React.CSSProperties => {
    if (count === 0) return { backgroundColor: 'var(--elevated-surface)' };
    if (count <= 2)
      return {
        backgroundColor: 'color-mix(in srgb, var(--activity-productive) 32%, transparent)',
      };
    if (count <= 5)
      return {
        backgroundColor: 'color-mix(in srgb, var(--activity-productive) 58%, transparent)',
      };
    if (count <= 10)
      return {
        backgroundColor: 'color-mix(in srgb, var(--activity-productive) 82%, transparent)',
      };
    return { backgroundColor: 'var(--activity-productive)' };
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-muted-foreground">
          <strong className="text-foreground">{totalInRange}</strong> contributions in the last{' '}
          {range === '365d' ? '12 months' : '90 days'}
        </span>
        <div className="flex rounded-lg border border-border bg-elevated/50 p-0.5">
          {(['90d', '365d'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                range === r
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {r === '365d' ? 'Full Year' : '90 Days'}
            </button>
          ))}
        </div>
      </div>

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
                      <div
                        key={cell.key}
                        title={`${cell.label}: ${cell.count} contribution${cell.count === 1 ? '' : 's'}`}
                        style={getCellStyle(cell.count)}
                        className="h-3 w-3 rounded-[3px] border border-border/40 transition-transform hover:scale-125"
                      />
                    ),
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-1.5 text-[11px] text-muted-foreground">
        <span>Less</span>
        {[0, 1, 3, 7, 12].map((lvl) => (
          <span
            key={lvl}
            style={getCellStyle(lvl)}
            className="h-3 w-3 rounded-[2px] border border-border/40"
          />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
