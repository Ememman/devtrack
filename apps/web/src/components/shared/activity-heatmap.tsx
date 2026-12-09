'use client';

import { useMemo, useState } from 'react';

interface ActivityHeatmapProps {
  data: Record<string, number>;
  defaultRange?: '90d' | '365d';
}

export function ActivityHeatmap({
  data,
  defaultRange = '365d',
}: ActivityHeatmapProps) {
  const [range, setRange] = useState<'90d' | '365d'>(defaultRange);
  const days = range === '365d' ? 364 : 91;

  const { cells, totalInRange } = useMemo(() => {
    const today = new Date();
    const list: Array<{ key: string; label: string; count: number }> = [];
    let sum = 0;

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const count = data[key] ?? 0;
      sum += count;
      list.push({
        key,
        label: d.toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        count,
      });
    }
    return { cells: list, totalInRange: sum };
  }, [data, days]);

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
        <div className="grid w-max grid-flow-col grid-rows-7 gap-1">
          {cells.map((cell) => (
            <div
              key={cell.key}
              title={`${cell.label}: ${cell.count} contribution${cell.count === 1 ? '' : 's'}`}
              style={getCellStyle(cell.count)}
              className="h-3 w-3 rounded-[3px] border border-border/40 transition-transform hover:scale-125"
            />
          ))}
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
