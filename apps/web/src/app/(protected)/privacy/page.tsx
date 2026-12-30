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

const COLLECTED_KEYS = [
  'privacyPage.collected1',
  'privacyPage.collected2',
  'privacyPage.collected3',
  'privacyPage.collected4',
  'privacyPage.collected5',
] as const;

const NEVER_COLLECTED_KEYS = [
  'privacyPage.neverCollected1',
  'privacyPage.neverCollected2',
  'privacyPage.neverCollected3',
  'privacyPage.neverCollected4',
  'privacyPage.neverCollected5',
] as const;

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
      toast.success(
        t('privacyPage.toastConsentSavedTitle'),
        t('privacyPage.toastConsentSavedDesc'),
      );
    },
    onError: () =>
      toast.error(
        t('privacyPage.toastSaveFailedTitle'),
        t('privacyPage.toastConsentSaveFailedDesc'),
      ),
  });

  const handleCompaction = async (dryRun: boolean) => {
    setCompacting(true);
    try {
      const res = await devtrackService.compactRetention({ dryRun, graceDays: 7 });
      setCompactionPreview(res);
      if (res.skipped) {
        toast.info(
          t('privacyPage.toastRetentionForeverTitle'),
          t('privacyPage.toastRetentionForeverDesc'),
        );
      } else if (dryRun) {
        toast.info(
          t('privacyPage.toastDryRunTitle'),
          t('privacyPage.toastDryRunDesc', {
            days: res.rolledUpDays,
            segments: res.deletedSegments,
          }),
        );
      } else {
        toast.success(
          t('privacyPage.toastCompactionDoneTitle'),
          t('privacyPage.toastCompactionDoneDesc', {
            days: res.rolledUpDays,
            softDeleted: res.softDeletedSegments ?? 0,
            deleted: res.deletedSegments,
          }),
        );
      }
    } catch {
      toast.error(
        t('privacyPage.toastCompactionFailedTitle'),
        t('privacyPage.toastCompactionFailedDesc'),
      );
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
        throw new Error(
          errBody?.message ?? t('privacyPage.csvExportStatusError', { status: res.status }),
        );
      }
      const csvText = await res.text();
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `devtrack-${dataset}-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(
        t('privacyPage.toastCsvExportedTitle'),
        t('privacyPage.toastCsvExportedDesc', { dataset }),
      );
    } catch (err) {
      toast.error(
        t('privacyPage.toastCsvFailedTitle'),
        err instanceof Error ? err.message : t('privacyPage.stepUpRequiredFallback'),
      );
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
      toast.success(
        t('privacyPage.toastExportDoneTitle'),
        t('privacyPage.toastExportDoneDesc'),
      );
    } catch (err) {
      toast.error(
        t('privacyPage.toastExportFailedTitle'),
        err instanceof Error ? err.message : t('privacyPage.stepUpRequiredFallback'),
      );
    }
  };

  const handlePermanentDelete = async () => {
    if (confirmDeleteText.trim() !== 'DELETE') return;
    setDeleting(true);
    try {
      await devtrackService.deleteAccount(getStepUpProof());
      authStorage.clear();
      await logout().catch(() => {});
      toast.info(
        t('privacyPage.toastDeletedTitle'),
        t('privacyPage.toastDeletedDesc'),
      );
      router.replace('/register');
    } catch (err) {
      toast.error(
        t('privacyPage.toastDeleteFailedTitle'),
        err instanceof Error ? err.message : t('privacyPage.toastDeleteFailedDesc'),
      );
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
              {t('privacyPage.collectsTitle')}
            </CardTitle>
            <CardDescription>{t('privacyPage.collectsDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-xs text-foreground/90">
              {COLLECTED_KEYS.map((key) => (
                <li key={key} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--success)]" />
                  <span>{t(key)}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="border-primary/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <XCircle className="h-4 w-4 text-primary" />
              {t('privacyPage.neverCollectsTitle')}
            </CardTitle>
            <CardDescription>{t('privacyPage.neverCollectsDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-xs text-foreground/90">
              {NEVER_COLLECTED_KEYS.map((key) => (
                <li key={key} className="flex items-start gap-2">
                  <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <span>{t(key)}</span>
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
            {t('privacyPage.protectionsTitle')}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-elevated/40 p-3.5 space-y-1">
            <div className="flex items-center gap-2 font-semibold text-foreground">
              <EyeOff className="h-4 w-4 text-primary" />
              {t('privacyPage.blocklistTitle')}
            </div>
            <p className="text-muted-foreground">{t('privacyPage.blocklistDesc')}</p>
            <Badge variant="productive" className="mt-1">
              {t('privacyPage.activeByDefault')}
            </Badge>
          </div>

          <div className="rounded-xl border border-border bg-elevated/40 p-3.5 space-y-1">
            <div className="flex items-center gap-2 font-semibold text-foreground">
              <Lock className="h-4 w-4 text-primary" />
              {t('privacyPage.titleStrippingTitle')}
            </div>
            <p className="text-muted-foreground">{t('privacyPage.titleStrippingDesc')}</p>
            <Badge variant="productive" className="mt-1">
              {t('privacyPage.activeByDefault')}
            </Badge>
          </div>

          <div className="rounded-xl border border-border bg-elevated/40 p-3.5 space-y-1">
            <div className="flex items-center gap-2 font-semibold text-foreground">
              <Keyboard className="h-4 w-4 text-primary" />
              {t('privacyPage.hotkeyTitle')}
            </div>
            <p className="text-muted-foreground">
              {t('privacyPage.hotkeyDescPrefix')}{' '}
              <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px]">
                Ctrl + Shift + P
              </kbd>{' '}
              {t('privacyPage.hotkeyDescSuffix')}
            </p>
            <Badge variant="outline" className="mt-1">
              {t('privacyPage.electronCompanionBadge')}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Eye className="h-4 w-4 text-primary" />
                {t('privacyPage.liveViewerTitle')}
              </CardTitle>
              <CardDescription>{t('privacyPage.liveViewerDesc')}</CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={refreshingPreview}
              onClick={() => void refetchTelemetryPreview()}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshingPreview ? 'animate-spin' : ''}`} />
              {t('common.refresh')}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'desktop', labelKey: 'privacyPage.sensorDesktop', icon: Monitor },
                { id: 'browser', labelKey: 'privacyPage.sensorBrowser', icon: Globe },
                { id: 'ide', labelKey: 'privacyPage.sensorIde', icon: Code2 },
                { id: 'calendar', labelKey: 'privacyPage.sensorCalendar', icon: Calendar },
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
                  <span>{t(tab.labelKey)}</span>
                  <span className="rounded-full bg-background/80 px-1.5 py-0.5 font-mono text-[10px]">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {loadingPreview || !activeSensorData ? (
            <div className="rounded-xl border border-border bg-elevated/30 p-6 text-center text-muted-foreground">
              {t('privacyPage.loadingPayloads')}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-elevated/30 px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-foreground">
                    {t('privacyPage.sensorStatus')}
                  </span>
                  <Badge variant={activeSensorData.optedIn ? 'productive' : 'outline'}>
                    {activeSensorData.optedIn
                      ? t('privacyPage.optedIn')
                      : t('privacyPage.optedOut')}
                  </Badge>
                </div>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {t('privacyPage.showingLatestRecords', {
                    count: activeSensorData.recentPayloads.length,
                  })}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="space-y-1.5 rounded-xl border border-[color:var(--success)]/25 bg-[color:var(--success)]/[0.04] p-3">
                  <p className="font-semibold text-[color:var(--success)]">
                    {t('privacyPage.fieldsAllowed')}
                  </p>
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
                  <p className="font-semibold text-primary">
                    {t('privacyPage.fieldsNeverSent')}
                  </p>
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
                    ? t('privacyPage.noPayloadsYet')
                    : t('privacyPage.sensorOptedOutDesc')}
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
                {t('privacyPage.consentTitle')}
              </CardTitle>
              <CardDescription>{t('privacyPage.consentDesc')}</CardDescription>
            </div>
            {prefs?.trackingConsentAcceptedAt ? (
              <Badge variant="productive">
                {t('privacyPage.consentAcceptedBadge', {
                  version: prefs.trackingConsentVersion ?? '1.0',
                  date: new Date(prefs.trackingConsentAcceptedAt).toLocaleDateString(),
                })}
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
                {t('privacyPage.confirmConsentBtn')}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
          {(
            [
              {
                key: 'optInGitHubSync',
                labelKey: 'privacyPage.optInGithubTitle',
                descKey: 'privacyPage.optInGithubDesc',
                checked: prefs?.optInGitHubSync ?? true,
              },
              {
                key: 'optInDesktopTracking',
                labelKey: 'privacyPage.optInDesktopTitle',
                descKey: 'privacyPage.optInDesktopDesc',
                checked: prefs?.optInDesktopTracking ?? false,
              },
              {
                key: 'optInBrowserExtension',
                labelKey: 'privacyPage.optInBrowserTitle',
                descKey: 'privacyPage.optInBrowserDesc',
                checked: prefs?.optInBrowserExtension ?? false,
              },
              {
                key: 'optInIdeTelemetry',
                labelKey: 'privacyPage.optInIdeTitle',
                descKey: 'privacyPage.optInIdeDesc',
                checked: prefs?.optInIdeTelemetry ?? false,
              },
              {
                key: 'optInCalendarSync',
                labelKey: 'privacyPage.optInCalendarTitle',
                descKey: 'privacyPage.optInCalendarDesc',
                checked: prefs?.optInCalendarSync ?? false,
              },
              {
                key: 'optInAiSummaries',
                labelKey: 'privacyPage.optInAiTitle',
                descKey: 'privacyPage.optInAiDesc',
                checked: prefs?.optInAiSummaries ?? false,
              },
              {
                key: 'optInWrappedAnalytics',
                labelKey: 'privacyPage.optInWrappedTitle',
                descKey: 'privacyPage.optInWrappedDesc',
                checked: prefs?.optInWrappedAnalytics ?? true,
              },
            ] as const
          ).map((item) => (
            <div
              key={item.key}
              className="flex items-start gap-3 rounded-xl border border-border bg-elevated/30 p-3.5"
            >
              <CraftCheckbox
                ariaLabel={t('privacyPage.toggleOptInAria', { label: t(item.labelKey) })}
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
                <p className="font-semibold text-foreground">{t(item.labelKey)}</p>
                <p className="text-muted-foreground">{t(item.descKey)}</p>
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
                {t('privacyPage.retentionTitle')}
              </CardTitle>
              <CardDescription>
                {t('privacyPage.retentionDescPrefix')}{' '}
                <strong>
                  {prefs?.rawSegmentRetentionDays === 0
                    ? t('privacyPage.forever')
                    : t('privacyPage.retentionDaysValue', {
                        days: prefs?.rawSegmentRetentionDays ?? 180,
                      })}
                </strong>
                {t('privacyPage.retentionDescSuffix')}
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
                {compacting
                  ? t('privacyPage.evaluating')
                  : t('privacyPage.previewDryRun')}
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={compacting}
                onClick={() => void handleCompaction(false)}
              >
                {t('privacyPage.runCompactionNow')}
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
                <p className="text-muted-foreground">{t('privacyPage.compactionMode')}</p>
                <p className="mt-0.5 font-mono font-semibold text-foreground">
                  {compactionPreview.dryRun
                    ? t('privacyPage.modeDryRun')
                    : t('privacyPage.modeApplied')}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">{t('privacyPage.daysRolledUp')}</p>
                <p className="mt-0.5 font-mono font-semibold text-foreground">
                  {compactionPreview.rolledUpDays}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">{t('privacyPage.softDeletedGrace')}</p>
                <p className="mt-0.5 font-mono font-semibold text-foreground">
                  {compactionPreview.softDeletedSegments ?? 0}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">{t('privacyPage.segmentsPurged')}</p>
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
            {t('privacyPage.exportDeleteTitle')}
          </CardTitle>
          <CardDescription>{t('privacyPage.exportDeleteDesc')}</CardDescription>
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
              {t('privacyPage.exportAllJson')}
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
                {t('privacyPage.csvDatasetBtn', { dataset: ds })}
              </Button>
            ))}
          </div>

          <p className="text-[11px] text-muted-foreground">
            <strong>{t('privacyPage.backupNoteTitle')}</strong>{' '}
            {t('privacyPage.backupNoteBody')}
          </p>

          <div className="space-y-2.5 rounded-xl border border-[color:var(--danger)]/35 bg-[color:var(--danger)]/[0.06] p-4 text-xs">
            <p className="font-semibold text-[color:var(--danger)]">
              {t('privacyPage.dangerZoneTitle')}
            </p>
            <p className="text-muted-foreground">
              {t('privacyPage.dangerZoneDescPrefix')}{' '}
              <code className="font-mono font-bold text-foreground">DELETE</code>{' '}
              {t('privacyPage.dangerZoneDescSuffix')}
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input
                value={confirmDeleteText}
                onChange={(e) => setConfirmDeleteText(e.target.value)}
                placeholder={t('privacyPage.confirmDeletePlaceholder')}
                className="h-9 font-mono text-xs sm:max-w-xs"
              />
              <Button
                type="button"
                variant="destructive"
                disabled={confirmDeleteText.trim() !== 'DELETE' || deleting}
                onClick={() => void handlePermanentDelete()}
              >
                <TrashBin className="h-4 w-4" />
                {deleting
                  ? t('privacyPage.deletingAccount')
                  : t('privacyPage.deleteAccountBtn')}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
