'use client';

import { ArrowDownToLine, ShieldCheck, TrashBin } from '@gravity-ui/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  CheckCircle2,
  Code2,
  Database,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Globe,
  Keyboard,
  Lock,
  Monitor,
  Play,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CraftCheckbox } from '@/components/ui/craft-transitions';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/use-auth';
import { useI18n } from '@/providers/i18n-provider';
import { useToast } from '@/providers/toast-provider';
import { devtrackService } from '@/services/devtrack.service';
import { authStorage } from '@/store/auth-storage';

const COLLECTED_ITEMS = [
  'GitHub metadata (repositories, commits, PRs, issues, reviews, contribution counts) synced 24/7.',
  'Active foreground Windows app name, executable identifier, and session duration during scheduled working hours.',
  'Authorized browser hostnames only (e.g. github.com, facebook.com) when the tab is active and focused.',
  'OS idle intervals (duration only) so idle time is never misclassified as productive or distracting.',
  'Projects, milestones, focus sessions, goals, and developer journal entries you explicitly create.',
];

const NEVER_COLLECTED_ITEMS = [
  'Source code, editor file contents, or clipboard contents.',
  'Keystrokes, mouse coordinates, screenshots, or webcam/microphone data.',
  'Private chat messages, Discord/Slack conversations, or emails (titles are stripped locally before sync).',
  'Password managers (1Password, Bitwarden, KeePass, Dashlane, LastPass, etc.) or banking/OTP windows.',
  'Incognito / InPrivate browsing tabs or unlisted website domains.',
];

export default function PrivacyCenterPage() {
  const router = useRouter();
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { logout } = useAuth();
  const toast = useToast();
  const [confirmDeleteText, setConfirmDeleteText] = useState('');
  const [stepUpPassword, setStepUpPassword] = useState('');
  const [stepUpTotp, setStepUpTotp] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [compacting, setCompacting] = useState(false);
  const [activeSensor, setActiveSensor] = useState<'desktop' | 'browser' | 'ide' | 'calendar'>(
    'desktop',
  );
  const [compactionPreview, setCompactionPreview] = useState<{
    skipped: boolean;
    dryRun?: boolean;
    retentionDays: number;
    cutoffDate?: string;
    rolledUpDays: number;
    softDeletedSegments?: number;
    deletedSegments: number;
  } | null>(null);

  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: () => devtrackService.getSettings(),
  });
  const prefs = settings?.preferences;

  const {
    data: telemetryPreview,
    isLoading: loadingPreview,
    isFetching: refreshingPreview,
    refetch: refetchTelemetryPreview,
  } = useQuery({
    queryKey: ['telemetry-preview'],
    queryFn: () => devtrackService.getTelemetryPreview(),
  });

  const activeSensorData = telemetryPreview?.sensors[activeSensor];

  const updateConsentMutation = useMutation({
    mutationFn: (body: Record<string, unknown>) => devtrackService.updateSettings(body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['settings'] });
      await queryClient.invalidateQueries({ queryKey: ['setup-health'] });
      toast.success('Privacy preferences saved', 'Your consent & feature opt-ins are updated.');
    },
    onError: () =>
      toast.error('Save failed', 'Could not update your privacy preferences right now.'),
  });

  const handleCompaction = async (dryRun: boolean) => {
    setCompacting(true);
    try {
      const res = await devtrackService.compactRetention({ dryRun, graceDays: 7 });
      setCompactionPreview(res);
      if (res.skipped) {
        toast.info('Retention set to Forever', 'No raw segments are eligible for compaction.');
      } else if (dryRun) {
        toast.info(
          'Dry-run preview ready',
          `${res.rolledUpDays} day(s) would be rolled up and ${res.deletedSegments} segment(s) purged.`,
        );
      } else {
        toast.success(
          'Compaction completed',
          `Rolled up ${res.rolledUpDays} day(s), soft-deleted ${res.softDeletedSegments ?? 0}, purged ${res.deletedSegments} segment(s).`,
        );
      }
    } catch {
      toast.error('Compaction failed', 'Could not evaluate retention compaction.');
    } finally {
      setCompacting(false);
    }
  };

  const getStepUpProof = () => ({
    ...(stepUpPassword ? { currentPassword: stepUpPassword } : {}),
    ...(stepUpTotp.trim() ? { totpCode: stepUpTotp.trim() } : {}),
  });

  const handleCsvExport = async (dataset: 'segments' | 'commits' | 'journal' | 'projects') => {
    try {
      const headers: Record<string, string> = {};
      const accessToken = authStorage.getAccessToken();
      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
      if (stepUpPassword) headers['X-Step-Up-Password'] = stepUpPassword;
      if (stepUpTotp.trim()) headers['X-Step-Up-Totp'] = stepUpTotp.trim();

      const res = await fetch(`/api/v1/settings/export/csv?dataset=${encodeURIComponent(dataset)}`, {
        method: 'GET',
        credentials: 'include',
        headers,
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => null)) as { message?: string } | null;
        throw new Error(errBody?.message ?? `CSV export failed (${res.status})`);
      }
      const csvText = await res.text();
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `devtrack-${dataset}-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('CSV exported', `Downloaded ${dataset} CSV.`);
    } catch (err) {
      toast.error('CSV export failed', err instanceof Error ? err.message : 'Step-up verification required.');
    }
  };

  const handleExport = async () => {
    try {
      const data = await devtrackService.exportData(getStepUpProof());
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `devtrack-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Export downloaded', 'Your full DevTrack JSON archive is ready.');
    } catch (err) {
      toast.error('Export failed', err instanceof Error ? err.message : 'Step-up verification required.');
    }
  };

  const handlePermanentDelete = async () => {
    if (confirmDeleteText.trim() !== 'DELETE') return;
    setDeleting(true);
    try {
      await devtrackService.deleteAccount(getStepUpProof());
      authStorage.clear();
      await logout().catch(() => {});
      toast.info('Account permanently deleted', 'All your DevTrack data has been erased.');
      router.replace('/register');
    } catch (err) {
      toast.error('Deletion failed', err instanceof Error ? err.message : 'Could not delete your account.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker={t('pages.privacy.kicker')}
        title={t('pages.privacy.title')}
        description={t('pages.privacy.description')}
        backLink={{ href: '/settings#privacy', label: t('pages.privacy.backLabel') }}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="border-[color:var(--success)]/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CheckCircle2 className="h-4 w-4 text-[color:var(--success)]" />
              What DevTrack Collects
            </CardTitle>
            <CardDescription>Only the minimum signals needed for developer analytics</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-xs text-foreground/90">
              {COLLECTED_ITEMS.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--success)]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="border-primary/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <XCircle className="h-4 w-4 text-primary" />
              What DevTrack NEVER Collects
            </CardTitle>
            <CardDescription>Enforced locally in Electron &amp; Extension before any network call</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-xs text-foreground/90">
              {NEVER_COLLECTED_ITEMS.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Built-In On-Device Protections
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-elevated/40 p-3.5 space-y-1">
            <div className="flex items-center gap-2 font-semibold text-foreground">
              <EyeOff className="h-4 w-4 text-primary" />
              Sensitive-App Blocklist
            </div>
            <p className="text-muted-foreground">
              Password managers (1Password, Bitwarden, KeePass, etc.) and banking/OTP/Incognito windows are dropped locally by default.
            </p>
            <Badge variant="productive" className="mt-1">Active by default</Badge>
          </div>

          <div className="rounded-xl border border-border bg-elevated/40 p-3.5 space-y-1">
            <div className="flex items-center gap-2 font-semibold text-foreground">
              <Lock className="h-4 w-4 text-primary" />
              Title Stripping
            </div>
            <p className="text-muted-foreground">
              Chat &amp; email apps (Discord, Slack, Teams, WhatsApp, Outlook) never record window titles — only app duration.
            </p>
            <Badge variant="productive" className="mt-1">Active by default</Badge>
          </div>

          <div className="rounded-xl border border-border bg-elevated/40 p-3.5 space-y-1">
            <div className="flex items-center gap-2 font-semibold text-foreground">
              <Keyboard className="h-4 w-4 text-primary" />
              Global Pause Hotkey
            </div>
            <p className="text-muted-foreground">
              Press <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px]">Ctrl + Shift + P</kbd> anywhere on Windows to pause or resume desktop tracking instantly.
            </p>
            <Badge variant="outline" className="mt-1">Electron Companion</Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Eye className="h-4 w-4 text-primary" />
                What Leaves My Device — Live Payload Viewer
              </CardTitle>
              <CardDescription>
                Inspect the exact sanitized payloads stored for your account from each opt-in sensor. No source code, full URLs, keystrokes, or incognito tabs are ever sent.
              </CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={refreshingPreview}
              onClick={() => void refetchTelemetryPreview()}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshingPreview ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'desktop', label: 'Desktop Companion', icon: Monitor },
                { id: 'browser', label: 'Browser Extension', icon: Globe },
                { id: 'ide', label: 'VS Code IDE', icon: Code2 },
                { id: 'calendar', label: 'Calendar (.ics)', icon: Calendar },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const sensor = telemetryPreview?.sensors[tab.id];
              const count = sensor?.recentPayloads.length ?? 0;
              const isSelected = activeSensor === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSensor(tab.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    isSelected
                      ? 'border-primary bg-primary/15 text-primary'
                      : 'border-border bg-elevated/40 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  <span className="rounded-full bg-background/80 px-1.5 py-0.5 font-mono text-[10px]">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {loadingPreview || !activeSensorData ? (
            <div className="rounded-xl border border-border bg-elevated/30 p-6 text-center text-muted-foreground">
              Loading recent sanitized payloads…
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-elevated/30 px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-foreground">Sensor Status:</span>
                  <Badge variant={activeSensorData.optedIn ? 'productive' : 'outline'}>
                    {activeSensorData.optedIn ? 'Opted In' : 'Opted Out'}
                  </Badge>
                </div>
                <span className="font-mono text-[11px] text-muted-foreground">
                  Showing latest {activeSensorData.recentPayloads.length} of up to 5 records
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="space-y-1.5 rounded-xl border border-[color:var(--success)]/25 bg-[color:var(--success)]/[0.04] p-3">
                  <p className="font-semibold text-[color:var(--success)]">Fields Allowed &amp; Stored</p>
                  <div className="flex flex-wrap gap-1.5">
                    {activeSensorData.storedFields.map((field) => (
                      <code
                        key={field}
                        className="rounded border border-border bg-background/80 px-1.5 py-0.5 font-mono text-[10px] text-foreground"
                      >
                        {field}
                      </code>
                    ))}
                  </div>
                </div>
                <div className="space-y-1.5 rounded-xl border border-primary/25 bg-primary/[0.04] p-3">
                  <p className="font-semibold text-primary">Never Sent / Redacted Locally</p>
                  <div className="flex flex-wrap gap-1.5">
                    {activeSensorData.neverStoredFields.map((field) => (
                      <span
                        key={field}
                        className="rounded border border-border bg-background/80 px-1.5 py-0.5 text-[10px] text-muted-foreground"
                      >
                        {field}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {activeSensorData.recentPayloads.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-background/50 p-5 text-center text-muted-foreground">
                  {activeSensorData.optedIn
                    ? 'No sanitized payloads have been received from this sensor yet.'
                    : 'This sensor is currently opted out — nothing leaves your device for this source.'}
                </div>
              ) : (
                <pre className="max-h-72 overflow-auto rounded-xl border border-border bg-background/80 p-3.5 font-mono text-[11px] leading-relaxed text-foreground">
                  {JSON.stringify(activeSensorData.recentPayloads, null, 2)}
                </pre>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Tracking Consent &amp; Per-Feature Opt-In
              </CardTitle>
              <CardDescription>
                Control exactly which telemetry sources are enabled for your account. Changes take effect immediately and are recorded in your audit log.
              </CardDescription>
            </div>
            {prefs?.trackingConsentAcceptedAt ? (
              <Badge variant="productive">
                Consent v{prefs.trackingConsentVersion ?? '1.0'} ·{' '}
                {new Date(prefs.trackingConsentAcceptedAt).toLocaleDateString()}
              </Badge>
            ) : (
              <Button
                type="button"
                size="sm"
                disabled={updateConsentMutation.isPending}
                onClick={() =>
                  updateConsentMutation.mutate({
                    acceptTrackingConsent: true,
                    trackingConsentVersion: '1.0',
                  })
                }
              >
                Confirm Tracking Consent (v1.0)
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
          {(
            [
              {
                key: 'optInGitHubSync',
                label: 'GitHub 24/7 Contribution Sync',
                desc: 'Sync repositories, commits, issues, PRs, and reviews via GitHub API & webhooks.',
                checked: prefs?.optInGitHubSync ?? true,
              },
              {
                key: 'optInDesktopTracking',
                label: 'Desktop Companion App Tracking',
                desc: 'Record foreground Windows app names & idle intervals during scheduled working hours.',
                checked: prefs?.optInDesktopTracking ?? false,
              },
              {
                key: 'optInBrowserExtension',
                label: 'Browser Extension Domain Tracking',
                desc: 'Record active tab durations only for explicitly authorized domains (never incognito).',
                checked: prefs?.optInBrowserExtension ?? false,
              },
              {
                key: 'optInIdeTelemetry',
                label: 'VS Code IDE Telemetry (Opt-In)',
                desc: 'Record workspace basename, programming languageId, and optional Git branch duration. Never collects code, filenames, or keystrokes.',
                checked: prefs?.optInIdeTelemetry ?? false,
              },
              {
                key: 'optInCalendarSync',
                label: 'Calendar Meeting Load Sync (Opt-In)',
                desc: 'Import read-only .ics meeting blocks (titles stripped by default; never attendees or descriptions) to measure deep-work windows.',
                checked: prefs?.optInCalendarSync ?? false,
              },
              {
                key: 'optInAiSummaries',
                label: 'Opt-In AI Engineering Summaries',
                desc: 'Generate weekly/standup summaries strictly from aggregate counts you preview and hash-confirm first. Never sends code, window titles, or emails.',
                checked: prefs?.optInAiSummaries ?? false,
              },
              {
                key: 'optInWrappedAnalytics',
                label: 'Monthly & Yearly Wrapped Reports',
                desc: 'Aggregate GitHub and productivity milestones into personal Wrapped snapshots.',
                checked: prefs?.optInWrappedAnalytics ?? true,
              },
            ] as const
          ).map((item) => (
            <div
              key={item.key}
              className="flex items-start gap-3 rounded-xl border border-border bg-elevated/30 p-3.5"
            >
              <CraftCheckbox
                ariaLabel={`Toggle ${item.label}`}
                checked={item.checked}
                onChange={(checked) =>
                  updateConsentMutation.mutate({
                    [item.key]: checked,
                    ...(checked && !prefs?.trackingConsentAcceptedAt
                      ? { acceptTrackingConsent: true, trackingConsentVersion: '1.0' }
                      : {}),
                  })
                }
              />
              <div className="space-y-0.5">
                <p className="font-semibold text-foreground">{item.label}</p>
                <p className="text-muted-foreground">{item.desc}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Database className="h-4 w-4 text-primary" />
                Retention &amp; Compaction Preview
              </CardTitle>
              <CardDescription>
                Current raw segment retention:{' '}
                <strong>
                  {prefs?.rawSegmentRetentionDays === 0
                    ? 'Forever'
                    : `${prefs?.rawSegmentRetentionDays ?? 180} days`}
                </strong>
                . Older segments are rolled into DailyProductivityRollup, soft-deleted for a 7-day grace period, and then purged.
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={compacting}
                onClick={() => void handleCompaction(true)}
              >
                <Play className="h-3.5 w-3.5" />
                {compacting ? 'Evaluating…' : 'Preview Dry-Run'}
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={compacting}
                onClick={() => void handleCompaction(false)}
              >
                Run Compaction Now
              </Button>
            </div>
          </div>
        </CardHeader>
        {compactionPreview ? (
          <CardContent>
            <div
              role="status"
              aria-live="polite"
              className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-elevated/35 p-3.5 text-xs sm:grid-cols-4"
            >
              <div>
                <p className="text-muted-foreground">Mode</p>
                <p className="mt-0.5 font-mono font-semibold text-foreground">
                  {compactionPreview.dryRun ? 'Dry-Run (No Changes)' : 'Applied'}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Days Rolled Up</p>
                <p className="mt-0.5 font-mono font-semibold text-foreground">
                  {compactionPreview.rolledUpDays}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Soft-Deleted (7d Grace)</p>
                <p className="mt-0.5 font-mono font-semibold text-foreground">
                  {compactionPreview.softDeletedSegments ?? 0}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Segments Purged</p>
                <p className="mt-0.5 font-mono font-semibold text-foreground">
                  {compactionPreview.deletedSegments}
                </p>
              </div>
            </div>
          </CardContent>
        ) : null}
      </Card>

      <Card className="border-[color:var(--danger)]/35">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-[color:var(--danger)]">
            <ShieldAlert className="h-4 w-4" />
            Export &amp; Permanent Account Deletion
          </CardTitle>
          <CardDescription>
            Download a full JSON archive of your data, or permanently delete your account and cascade-erase every collection in MongoDB.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-3.5 text-xs">
            <p className="font-semibold text-foreground">{t('pages.privacy.stepUpLabel')}</p>
            <p className="text-[11px] text-muted-foreground">{t('pages.privacy.stepUpHint')}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <Input
                type="password"
                autoComplete="current-password"
                value={stepUpPassword}
                onChange={(e) => setStepUpPassword(e.target.value)}
                placeholder={t('pages.privacy.stepUpPasswordPlaceholder')}
                className="h-9 text-xs"
              />
              <Input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={stepUpTotp}
                onChange={(e) => setStepUpTotp(e.target.value)}
                placeholder={t('pages.privacy.stepUpTotpPlaceholder')}
                className="h-9 font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => void handleExport()}>
              <ArrowDownToLine className="h-4 w-4" />
              Export All Data (JSON)
            </Button>
            {(['segments', 'commits', 'journal', 'projects'] as const).map((ds) => (
              <Button
                key={ds}
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void handleCsvExport(ds)}
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                CSV: {ds}
              </Button>
            ))}
          </div>

          <p className="text-[11px] text-muted-foreground">
            <strong>Backup-retention note:</strong> Permanent deletion immediately erases all live MongoDB records across every collection. Encrypted MongoDB Atlas point-in-time snapshots expire automatically according to your Atlas backup retention window (typically 7–35 days) and are never restored for deleted accounts.
          </p>

          <div className="space-y-2.5 rounded-xl border border-[color:var(--danger)]/35 bg-[color:var(--danger)]/[0.06] p-4 text-xs">
            <p className="font-semibold text-[color:var(--danger)]">
              Danger Zone — Permanent Account Deletion (Irreversible)
            </p>
            <p className="text-muted-foreground">
              Type <code className="font-mono font-bold text-foreground">DELETE</code> below to permanently erase your user account, sessions, GitHub records, desktop activity segments, projects, journal, goals, and Wrapped reports.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input
                value={confirmDeleteText}
                onChange={(e) => setConfirmDeleteText(e.target.value)}
                placeholder="Type DELETE to confirm"
                className="h-9 font-mono text-xs sm:max-w-xs"
              />
              <Button
                type="button"
                variant="destructive"
                disabled={confirmDeleteText.trim() !== 'DELETE' || deleting}
                onClick={() => void handlePermanentDelete()}
              >
                <TrashBin className="h-4 w-4" />
                {deleting ? 'Deleting...' : 'Permanently Delete Account'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
