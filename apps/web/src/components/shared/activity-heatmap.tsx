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

  const getColor = (count: number) => {
    if (count === 0) return 'bg-muted/60';
    if (count <= 2) return 'bg-emerald-900/80';
    if (count <= 5) return 'bg-emerald-700';
    if (count <= 10) return 'bg-emerald-500';
    return 'bg-emerald-400';
  };

  return (
    <div className="space-y-2">
      <div className="grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto pb-1">
        {cells.map((cell) => (
          <div
            key={cell.key}
            title={`${cell.key}: ${cell.count} contribution${cell.count === 1 ? '' : 's'}`}
            className={`h-3.5 w-3.5 rounded-[3px] transition-colors ${getColor(cell.count)}`}
          />
        ))}
      </div>
      <div className="flex items-center justify-end gap-1.5 text-[11px] text-muted-foreground">
        <span>Less</span>
        <span className="h-3 w-3 rounded-[2px] bg-muted/60" />
        <span className="h-3 w-3 rounded-[2px] bg-emerald-900/80" />
        <span className="h-3 w-3 rounded-[2px] bg-emerald-700" />
        <span className="h-3 w-3 rounded-[2px] bg-emerald-500" />
        <span className="h-3 w-3 rounded-[2px] bg-emerald-400" />
        <span>More</span>
      </div>
    </div>
  );
}
