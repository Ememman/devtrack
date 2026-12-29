'use client';

import { formatDurationSeconds } from '@devtrack/shared-utils';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Check,
  ClipboardList,
  Copy,
  Download,
  GitCommitHorizontal,
  GitPullRequest,
  Timer,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CraftCheckbox } from '@/components/ui/craft-transitions';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';
import { devtrackService } from '@/services/devtrack.service';

type ReportRange = 'daily' | 'weekly';
type OutputFormat = 'markdown' | 'slack' | 'plain';

export default function StandupDigestPage() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [range, setRange] = useState<ReportRange>('daily');
  const [format, setFormat] = useState<OutputFormat>('markdown');
  const [copied, setCopied] = useState(false);

  const [includeCommits, setIncludeCommits] = useState(true);
  const [includePrs, setIncludePrs] = useState(true);
  const [includeIssues, setIncludeIssues] = useState(true);
  const [includeProductivity, setIncludeProductivity] = useState(true);
  const [includeJournal, setIncludeJournal] = useState(true);

  const [todayPlan, setTodayPlan] = useState('');
  const [blockers, setBlockers] = useState('');

  const { data: commitsRes, isLoading: loadingCommits } = useQuery({
    queryKey: ['standup-commits'],
    queryFn: () => devtrackService.listCommits({ page: 1, limit: 50 }),
  });

  const { data: prsRes, isLoading: loadingPrs } = useQuery({
    queryKey: ['standup-prs'],
    queryFn: () => devtrackService.listPullRequests({ page: 1, limit: 30 }),
  });

  const { data: issuesRes } = useQuery({
    queryKey: ['standup-issues'],
    queryFn: () => devtrackService.listIssues({ page: 1, limit: 25 }),
  });

  const { data: productivity } = useQuery({
    queryKey: ['productivity', range],
    queryFn: () => devtrackService.getProductivity(range),
  });

  const { data: focusSessions } = useQuery({
    queryKey: ['focus-sessions'],
    queryFn: () => devtrackService.listFocusSessions(),
  });

  const { data: journals } = useQuery({
    queryKey: ['journal'],
    queryFn: () => devtrackService.listJournal(),
  });

  const cutoffMs = useMemo(
    () => Date.now() - (range === 'daily' ? 24 : 7 * 24) * 3_600_000,
    [range],
  );

  const recentCommits = useMemo(
    () =>
      (commitsRes?.items ?? []).filter(
        (c) => new Date(c.committedAt).getTime() >= cutoffMs,
      ),
    [commitsRes?.items, cutoffMs],
  );

  const recentPrs = useMemo(
    () =>
      (prsRes?.items ?? []).filter(
        (p) =>
          new Date(p.openedAt).getTime() >= cutoffMs ||
          p.status === 'open',
      ),
    [prsRes?.items, cutoffMs],
  );

  const recentIssues = useMemo(
    () =>
      (issuesRes?.items ?? []).filter(
        (i) => new Date(i.openedAt).getTime() >= cutoffMs,
      ),
    [issuesRes?.items, cutoffMs],
  );

  const recentFocus = useMemo(
    () =>
      (focusSessions ?? []).filter(
        (f) => new Date(f.startedAt).getTime() >= cutoffMs,
      ),
    [focusSessions, cutoffMs],
  );

  const recentJournal = useMemo(
    () =>
      (journals ?? []).filter(
        (j) => new Date(j.date).getTime() >= cutoffMs,
      ),
    [journals, cutoffMs],
  );

  const generatedReport = useMemo(() => {
    const dateLabel = new Date().toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const heading =
      range === 'daily'
        ? `Daily Standup — ${dateLabel}`
        : `Weekly Engineering Digest — ${dateLabel}`;

    const h = (text: string) =>
      format === 'markdown'
        ? `### ${text}`
        : format === 'slack'
          ? `*${text}*`
          : `${text.toUpperCase()}`;

    const code = (val: string) =>
      format === 'plain' ? val : `\`${val}\``;

    const lines: string[] = [
      format === 'markdown' ? `## ${heading}` : format === 'slack' ? `*${heading}*` : heading,
      '',
    ];

    lines.push(h(range === 'daily' ? 'Completed (Last 24h)' : 'Highlights (Last 7 Days)'));

    let hasCompleted = false;

    if (includeCommits && recentCommits.length > 0) {
      hasCompleted = true;
      for (const c of recentCommits.slice(0, 12)) {
        const firstLine = c.message.split('\n')[0].trim();
        lines.push(`- ${firstLine} (${code(c.repositoryName)} · ${code(c.sha.slice(0, 7))})`);
      }
      if (recentCommits.length > 12) {
        lines.push(`- ...and ${recentCommits.length - 12} more commits`);
      }
    }

    if (includePrs && recentPrs.length > 0) {
      hasCompleted = true;
      for (const pr of recentPrs.slice(0, 8)) {
        lines.push(
          `- PR #${pr.prNumber} [${pr.status}]: ${pr.title} (${code(pr.repositoryName)})`,
        );
      }
    }

    if (includeIssues && recentIssues.length > 0) {
      hasCompleted = true;
      for (const iss of recentIssues.slice(0, 6)) {
        lines.push(
          `- Issue #${iss.issueNumber} [${iss.status}]: ${iss.title} (${code(iss.repositoryName)})`,
        );
      }
    }

    if (!hasCompleted) {
      lines.push('- No GitHub commits, PRs, or issues recorded in this window yet.');
    }

    if (includeProductivity && productivity) {
      lines.push('');
      lines.push(h('Focus & Productivity'));
      lines.push(
        `- Productive Active Time: ${formatDurationSeconds(productivity.productiveSeconds)} (${productivity.productivityPercentage}% score)`,
      );
      if (recentFocus.length > 0) {
        const totalFocusMin = Math.round(
          recentFocus.reduce((acc, f) => acc + f.actualProductiveSeconds, 0) / 60,
        );
        lines.push(
          `- Focus Sessions: ${recentFocus.length} session(s) totaling ${totalFocusMin}m`,
        );
      }
    }

    if (includeJournal && recentJournal.length > 0) {
      lines.push('');
      lines.push(h('Developer Journal Notes'));
      for (const entry of recentJournal.slice(0, 5)) {
        lines.push(`- [${entry.category}] ${entry.title}`);
      }
    }

    if (todayPlan.trim()) {
      lines.push('');
      lines.push(h(range === 'daily' ? "Today's Priorities" : 'Next Week Focus'));
      for (const line of todayPlan.split('\n').filter((l) => l.trim())) {
        lines.push(`- ${line.replace(/^[-*]\s*/, '').trim()}`);
      }
    }

    lines.push('');
    lines.push(h('Blockers'));
    if (blockers.trim()) {
      for (const line of blockers.split('\n').filter((l) => l.trim())) {
        lines.push(`- ${line.replace(/^[-*]\s*/, '').trim()}`);
      }
    } else {
      lines.push('- None');
    }

    return lines.join('\n');
  }, [
    range,
    format,
    includeCommits,
    includePrs,
    includeIssues,
    includeProductivity,
    includeJournal,
    recentCommits,
    recentPrs,
    recentIssues,
    productivity,
    recentFocus,
    recentJournal,
    todayPlan,
    blockers,
  ]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedReport);
      setCopied(true);
      toast.success(
        'Report copied',
        `${range === 'daily' ? 'Daily standup' : 'Weekly digest'} copied as ${format}.`,
      );
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Copy failed', 'Could not access clipboard.');
    }
  };

  const handleDownload = () => {
    const blob = new Blob([generatedReport], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `devtrack-${range}-standup-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Markdown downloaded', 'Your engineering digest file is ready.');
  };

  const saveToJournal = useMutation({
    mutationFn: () => {
      const dateLabel = new Date().toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
      return devtrackService.createJournal({
        title:
          range === 'daily'
            ? `End-of-Day Standup — ${dateLabel}`
            : `Weekly Digest — ${dateLabel}`,
        description: generatedReport,
        category: 'reflection',
        tags: [range === 'daily' ? 'eod-review' : 'weekly-digest', 'standup'],
        tomorrowsGoals: todayPlan.trim() || undefined,
      });
    },
    onSuccess: () => {
      toast.success('Saved to Journal', 'Recorded as a reflection in your Developer Journal.');
      void queryClient.invalidateQueries({ queryKey: ['journal'] });
    },
    onError: () => {
      toast.error('Save failed', 'Could not save digest to Journal.');
    },
  });

  const isLoading = loadingCommits || loadingPrs;

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker={t('pages.standup.kicker')}
        title={t('pages.standup.title')}
        badge={
          <Badge variant="outline" className="font-mono text-[11px]">
            {range === 'daily' ? 'Last 24h' : 'Last 7d'}
          </Badge>
        }
        description={t('pages.standup.description')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-border bg-card p-1">
              {(['daily', 'weekly'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                    range === r
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {r === 'daily' ? 'Daily (24h)' : 'Weekly (7d)'}
                </button>
              ))}
            </div>
            <Button type="button" size="sm" onClick={() => void handleCopy()}>
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy Report'}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={handleDownload}>
              <Download className="h-3.5 w-3.5" />
              Export .md
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={saveToJournal.isPending}
              onClick={() => saveToJournal.mutate()}
            >
              <BookOpen className="h-3.5 w-3.5" />
              {saveToJournal.isPending ? 'Saving…' : 'Save to Journal'}
            </Button>
          </div>
        }
      />

      {/* Quick Live Signal Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <GitCommitHorizontal className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Commits</p>
              <p className="font-mono text-xl font-bold text-foreground">
                {recentCommits.length}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[color:var(--info)]/15 text-[color:var(--info)]">
              <GitPullRequest className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Active / Recent PRs</p>
              <p className="font-mono text-xl font-bold text-foreground">
                {recentPrs.length}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[color:var(--success)]/15 text-[color:var(--success)]">
              <Timer className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Productive Time</p>
              <p className="font-mono text-xl font-bold text-foreground">
                {productivity ? formatDurationSeconds(productivity.productiveSeconds) : '—'}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[color:var(--warning)]/15 text-[color:var(--warning)]">
              <ClipboardList className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Journal Entries</p>
              <p className="font-mono text-xl font-bold text-foreground">
                {recentJournal.length}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {isLoading ? (
        <LoadingSkeleton className="h-80" />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Controls */}
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-base">Customize Digest</CardTitle>
              <CardDescription>
                Choose output format, toggle data sections, and add your priorities or blockers.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <p className="font-semibold text-foreground">Output Format</p>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'markdown', label: 'Markdown' },
                      { id: 'slack', label: 'Slack / Discord' },
                      { id: 'plain', label: 'Plain Text' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFormat(opt.id)}
                      className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        format === opt.id
                          ? 'border-primary bg-primary/15 text-primary'
                          : 'border-border bg-elevated/40 text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-semibold text-foreground">Included Sections</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[
                    { label: 'GitHub Commits', checked: includeCommits, set: setIncludeCommits },
                    { label: 'Pull Requests', checked: includePrs, set: setIncludePrs },
                    { label: 'Issues', checked: includeIssues, set: setIncludeIssues },
                    {
                      label: 'Focus & Productivity',
                      checked: includeProductivity,
                      set: setIncludeProductivity,
                    },
                    { label: 'Dev Journal', checked: includeJournal, set: setIncludeJournal },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center gap-2 rounded-lg border border-border bg-elevated/30 px-2.5 py-2"
                    >
                      <CraftCheckbox
                        ariaLabel={`Include ${item.label}`}
                        checked={item.checked}
                        onChange={item.set}
                      />
                      <span className="text-foreground">{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="standup-today" className="block font-semibold text-foreground">
                  {range === 'daily' ? "Today's Priorities (one per line)" : 'Next Week Focus'}
                </label>
                <textarea
                  id="standup-today"
                  rows={3}
                  value={todayPlan}
                  onChange={(e) => setTodayPlan(e.target.value)}
                  placeholder="Ship auth step-up verification&#10;Review desktop companion release notes"
                  className="w-full rounded-xl border border-border bg-background p-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="standup-blockers" className="block font-semibold text-foreground">
                  Blockers (optional)
                </label>
                <textarea
                  id="standup-blockers"
                  rows={2}
                  value={blockers}
                  onChange={(e) => setBlockers(e.target.value)}
                  placeholder="Waiting on code-signing certificate..."
                  className="w-full rounded-xl border border-border bg-background p-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
              </div>
            </CardContent>
          </Card>

          {/* Right Live Preview */}
          <Card className="flex flex-col lg:col-span-7">
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
              <div>
                <CardTitle className="text-base">Live Preview</CardTitle>
                <CardDescription>
                  Ready to paste into Slack, Discord, Teams, or GitHub Discussions.
                </CardDescription>
              </div>
              <Badge variant="outline" className="font-mono text-[10px] uppercase">
                {format}
              </Badge>
            </CardHeader>
            <CardContent className="flex-1">
              <pre className="max-h-[520px] overflow-auto whitespace-pre-wrap rounded-xl border border-border bg-background/80 p-4 font-mono text-xs leading-relaxed text-foreground">
                {generatedReport}
              </pre>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
