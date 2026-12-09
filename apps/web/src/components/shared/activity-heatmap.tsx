'use client';

interface ActivityHeatmapProps {
  data: Record<string, number>;
  days?: number;
}

export function ActivityHeatmap({ data, days = 91 }: ActivityHeatmapProps) {
  const today = new Date();
  const cells: Array<{ key: string; count: number }> = [];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    cells.push({ key, count: data[key] ?? 0 });
  }

  const getCellStyle = (count: number): React.CSSProperties => {
    if (count === 0) return { backgroundColor: 'var(--elevated-surface)' };
    if (count <= 2) return { backgroundColor: 'color-mix(in srgb, var(--activity-productive) 32%, transparent)' };
    if (count <= 5) return { backgroundColor: 'color-mix(in srgb, var(--activity-productive) 58%, transparent)' };
    if (count <= 10) return { backgroundColor: 'color-mix(in srgb, var(--activity-productive) 82%, transparent)' };
    return { backgroundColor: 'var(--activity-productive)' };
  };

  return (
    <div className="space-y-2.5">
      <div className="grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto pb-1">
        {cells.map((cell) => (
          <div
            key={cell.key}
            title={`${cell.key}: ${cell.count} contribution${cell.count === 1 ? '' : 's'}`}
            style={getCellStyle(cell.count)}
            className="h-3.5 w-3.5 rounded-[3px] border border-border/40 transition-transform hover:scale-110"
          />
        ))}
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
