'use client';

import { BarChart3, Table2 } from 'lucide-react';
import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

function ViewModeToggle({
  asTable,
  onToggle,
  label,
}: {
  asTable: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={asTable}
      aria-label={`${asTable ? 'Show chart' : 'Show data table'} for ${label}`}
      className="inline-flex items-center gap-1 rounded-md border border-border bg-elevated/60 px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      {asTable ? (
        <>
          <BarChart3 className="h-3 w-3" /> Chart
        </>
      ) : (
        <>
          <Table2 className="h-3 w-3" /> Table
        </>
      )}
    </button>
  );
}

export function DashboardDonutChart({
  data,
}: {
  data: Array<{ name: string; value: number; color: string }>;
}) {
  const [asTable, setAsTable] = useState(false);

  return (
    <div className="relative h-full w-full">
      <div className="absolute top-0 right-0 z-10">
        <ViewModeToggle
          asTable={asTable}
          onToggle={() => setAsTable((v) => !v)}
          label="Activity distribution"
        />
      </div>
      {asTable ? (
        <div className="h-full overflow-y-auto pt-7">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">Activity distribution in minutes</caption>
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th scope="col" className="py-1.5 font-medium">
                  Category
                </th>
                <th scope="col" className="py-1.5 text-right font-medium">
                  Minutes
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {data.map((row) => (
                <tr key={row.name}>
                  <td className="py-1.5 font-medium text-foreground">{row.name}</td>
                  <td className="py-1.5 text-right font-mono text-muted-foreground">
                    {row.value}m
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={48}
              outerRadius={72}
              paddingAngle={4}
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

export function ProductivityPieChart({
  data,
}: {
  data: Array<{ name: string; value: number; color: string }>;
}) {
  const [asTable, setAsTable] = useState(false);

  return (
    <div className="relative h-full w-full">
      <div className="absolute top-0 right-0 z-10">
        <ViewModeToggle
          asTable={asTable}
          onToggle={() => setAsTable((v) => !v)}
          label="Time distribution"
        />
      </div>
      {asTable ? (
        <div className="h-full overflow-y-auto pt-8">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">Time distribution in minutes</caption>
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th scope="col" className="py-1.5 font-medium">
                  Category
                </th>
                <th scope="col" className="py-1.5 text-right font-medium">
                  Minutes
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {data.map((row) => (
                <tr key={row.name}>
                  <td className="py-1.5 font-medium text-foreground">{row.name}</td>
                  <td className="py-1.5 text-right font-mono text-muted-foreground">
                    {row.value}m
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={55}
              outerRadius={90}
              paddingAngle={3}
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

export function TopAppsBarChart({
  data,
}: {
  data: Array<{ name: string; minutes: number; classification: string }>;
}) {
  const [asTable, setAsTable] = useState(false);

  return (
    <div className="relative h-full w-full">
      <div className="absolute top-0 right-0 z-10">
        <ViewModeToggle
          asTable={asTable}
          onToggle={() => setAsTable((v) => !v)}
          label="Top applications and websites"
        />
      </div>
      {asTable ? (
        <div className="h-full overflow-y-auto pt-8">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">Top applications and websites in minutes</caption>
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th scope="col" className="py-1.5 font-medium">
                  Application / Domain
                </th>
                <th scope="col" className="py-1.5 font-medium">
                  Classification
                </th>
                <th scope="col" className="py-1.5 text-right font-medium">
                  Minutes
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {data.map((row) => (
                <tr key={row.name}>
                  <td className="py-1.5 font-medium text-foreground">{row.name}</td>
                  <td className="py-1.5 capitalize text-muted-foreground">
                    {row.classification}
                  </td>
                  <td className="py-1.5 text-right font-mono text-muted-foreground">
                    {row.minutes}m
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
            <Tooltip />
            <Bar dataKey="minutes" fill="var(--primary)" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

export function CommitsBarChart({
  data,
}: {
  data: Array<{ date: string; count: number }>;
}) {
  const [asTable, setAsTable] = useState(false);

  return (
    <div className="relative h-full w-full">
      <div className="absolute top-0 right-0 z-10">
        <ViewModeToggle
          asTable={asTable}
          onToggle={() => setAsTable((v) => !v)}
          label="Daily commit frequency"
        />
      </div>
      {asTable ? (
        <div className="h-full overflow-y-auto pt-8">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">Daily commit counts</caption>
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th scope="col" className="py-1.5 font-medium">
                  Date
                </th>
                <th scope="col" className="py-1.5 text-right font-medium">
                  Commits
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {data.map((row) => (
                <tr key={row.date}>
                  <td className="py-1.5 font-mono text-foreground">{row.date}</td>
                  <td className="py-1.5 text-right font-mono text-muted-foreground">
                    {row.count}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
            <Tooltip />
            <Bar dataKey="count" fill="var(--primary)" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
