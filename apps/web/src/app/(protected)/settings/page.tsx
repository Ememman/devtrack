'use client';

import type { ActivityClassification, DailyScheduleWindow } from '@devtrack/shared-types';
import {
  ArrowDownToLine,
  ArrowsRotateRight,
  Display,
  LogoGithub,
  Moon,
  Pause,
  Person,
  Play,
  Plus,
  ShieldCheck,
  Sun,
  TrashBin,
} from '@gravity-ui/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarClock,
  Check,
  Copy,
  Search,
  Shuffle,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { PasskeysCard } from '@/components/shared/passkeys-card';
import { SecuritySessionsCard } from '@/components/shared/security-sessions-card';
import { AnimatedSelect } from '@/components/ui/animated-select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { TimePicker } from '@/components/ui/time-picker';
import { useAuth } from '@/hooks/use-auth';
import { useGitHubSync } from '@/hooks/use-github-sync';
import { LOCALE_METADATA, SUPPORTED_LOCALES, type Locale } from '@/i18n/config';
import { generateMultiavatarDataUri, resolveUserAvatar } from '@/lib/avatar';
import {
  getSavedBridgeSecret,
  saveBridgeSecret,
  verifyLocalBridgePairing,
  type BridgePairingStatus,
} from '@/lib/bridge-client';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';
import { useTheme, type ThemePreference } from '@/providers/theme-provider';
import { useToast } from '@/providers/toast-provider';
import { devtrackService } from '@/services/devtrack.service';

function parseTimeToMinutes(time?: string | null): number {
  if (!time || !time.includes(':')) return 0;
  const [h, m] = time.split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

function getWindowDurationHours(w: DailyScheduleWindow): number {
  if (!w.enabled || !w.startTime || !w.endTime) return 0;
  const diff = parseTimeToMinutes(w.endTime) - parseTimeToMinutes(w.startTime);
  return diff > 0 ? Math.round((diff / 60) * 10) / 10 : 0;
}

function EmberSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
        checked
          ? 'border-primary bg-primary shadow-sm shadow-primary/35'
          : 'border-border bg-elevated hover:border-foreground/30',
      )}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 520, damping: 32 }}
        className={cn(
          'pointer-events-none block h-4 w-4 rounded-full bg-white shadow-sm',
          checked ? 'translate-x-5' : 'translate-x-1',
        )}
      />
    </button>
  );
}

type SettingsTabId = 'account' | 'integrations' | 'security' | 'tracking' | 'privacy';

const SETTINGS_TABS: Array<{
  id: SettingsTabId;
  labelKey: string;
  hintKey: string;
  icon: ComponentType<{ className?: string }>;
}> = [
  { id: 'account', labelKey: 'pages.settings.tabs.account', hintKey: 'pages.settings.tabs.accountHint', icon: Person },
  { id: 'integrations', labelKey: 'pages.settings.tabs.integrations', hintKey: 'pages.settings.tabs.integrationsHint', icon: LogoGithub },
  { id: 'security', labelKey: 'pages.settings.tabs.security', hintKey: 'pages.settings.tabs.securityHint', icon: ShieldCheck },
  { id: 'tracking', labelKey: 'pages.settings.tabs.tracking', hintKey: 'pages.settings.tabs.trackingHint', icon: CalendarClock },
  { id: 'privacy', labelKey: 'pages.settings.tabs.privacy', hintKey: 'pages.settings.tabs.privacyHint', icon: Display },
];

const HASH_TO_TAB: Record<string, SettingsTabId> = {
  profile: 'account',
  appearance: 'account',
  github: 'integrations',
  devices: 'integrations',
  security: 'security',
  schedule: 'tracking',
  classifications: 'tracking',
  privacy: 'privacy',
  legal: 'privacy',
};

const IDLE_PRESETS = [3, 5, 10, 15];

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const { user, refreshUser } = useAuth();
  const { locale, setLocale, t } = useI18n();
  const [activeTab, setActiveTab] = useState<SettingsTabId>('account');

  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash.replace(/^#/, '').toLowerCase();
      if (hash && HASH_TO_TAB[hash]) {
        setActiveTab(HASH_TO_TAB[hash]);
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);
  const { theme, setTheme } = useTheme();
  const toast = useToast();
  const { isSyncing, requestSync } = useGitHubSync();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [compacting, setCompacting] = useState(false);

  const { data: settingsData } = useQuery({
    queryKey: ['settings'],
    queryFn: () => devtrackService.getSettings(),
  });

  const weekStartsOn = (settingsData?.preferences?.weekStartsOn ?? 1) as 0 | 1;
  const rawRetentionDays = (settingsData?.preferences?.rawSegmentRetentionDays ?? 180) as
    | 0
    | 90
    | 180
    | 365;

  const updateLifecyclePref = useMutation({
    mutationFn: (body: {
      weekStartsOn?: 0 | 1;
      rawSegmentRetentionDays?: 0 | 90 | 180 | 365;
      acceptTrackingConsent?: boolean;
      trackingConsentVersion?: string;
    }) => devtrackService.updateSettings(body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['settings'] });
      void queryClient.invalidateQueries({ queryKey: ['productivity'] });
      void queryClient.invalidateQueries({ queryKey: ['setup-health'] });
      toast.success(
        t('settingsPage.toastPrefsSavedTitle'),
        t('settingsPage.toastPrefsSavedDesc'),
      );
    },
    onError: () =>
      toast.error(
        t('settingsPage.toastUpdateFailedTitle'),
        t('settingsPage.toastPrefsSaveFailedDesc'),
      ),
  });

  const handleCompactNow = async () => {
    setCompacting(true);
    try {
      const res = await devtrackService.compactRetention();
      if (res.skipped) {
        toast.info(
          t('settingsPage.toastRetentionForeverTitle'),
          t('settingsPage.toastRetentionForeverDesc'),
        );
      } else {
        toast.success(
          t('settingsPage.toastCompactionCompleteTitle'),
          t('settingsPage.toastCompactionCompleteDesc', {
            days: res.rolledUpDays,
            segments: res.deletedSegments,
          }),
        );
      }
    } catch {
      toast.error(
        t('settingsPage.toastCompactionFailedTitle'),
        t('settingsPage.toastCompactionFailedDesc'),
      );
    } finally {
      setCompacting(false);
    }
  };

  const [displayName, setDisplayName] = useState(user?.name ?? '');
  const [avatarUrl, setAvatarUrl] = useState(
    resolveUserAvatar(user?.avatarUrl, user?.username ?? 'devtrack'),
  );
  const [editableWindows, setEditableWindows] = useState<DailyScheduleWindow[]>([]);
  const [idleMinutes, setIdleMinutes] = useState(5);

  const [ghToken, setGhToken] = useState('');
  const [deviceName, setDeviceName] = useState('Windows Workstation');
  const [issuedDeviceToken, setIssuedDeviceToken] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState(false);
  const [bridgeSecretInput, setBridgeSecretInput] = useState('');
  const [bridgeStatus, setBridgeStatus] = useState<BridgePairingStatus>('unpaired');
  const [verifyingBridge, setVerifyingBridge] = useState(false);

  useEffect(() => {
    const saved = getSavedBridgeSecret();
    if (saved) {
      setBridgeSecretInput(saved);
      void verifyLocalBridgePairing(saved).then((res) => setBridgeStatus(res.status));
    }
  }, []);

  const handleVerifyBridge = async () => {
    setVerifyingBridge(true);
    saveBridgeSecret(bridgeSecretInput);
    const res = await verifyLocalBridgePairing(bridgeSecretInput);
    setBridgeStatus(res.status);
    setVerifyingBridge(false);
    if (res.status === 'paired') {
      toast.success(
        t('settingsPage.toastBridgePairedTitle'),
        t('settingsPage.toastBridgePairedDesc'),
      );
    } else if (res.status === 'invalid_secret') {
      toast.error(
        t('settingsPage.toastBridgeInvalidTitle'),
        t('settingsPage.toastBridgeInvalidDesc'),
      );
    } else if (res.status === 'unpaired') {
      toast.info(
        t('settingsPage.toastBridgeUnpairedTitle'),
        t('settingsPage.toastBridgeUnpairedDesc'),
      );
    } else {
      toast.warning(
        t('settingsPage.toastBridgeOfflineTitle'),
        t('settingsPage.toastBridgeOfflineDesc'),
      );
    }
  };

  const [ruleKind, setRuleKind] = useState<'app' | 'domain'>('app');
  const [ruleIdentifier, setRuleIdentifier] = useState('');
  const [ruleDisplayName, setRuleDisplayName] = useState('');
  const [ruleClass, setRuleClass] = useState<ActivityClassification>('productive');
  const [ruleSearch, setRuleSearch] = useState('');
  const [ruleFilterKind, setRuleFilterKind] = useState<'all' | 'app' | 'domain'>('all');

  useEffect(() => {
    if (user) {
      setDisplayName(user.name);
      setAvatarUrl(resolveUserAvatar(user.avatarUrl, user.username));
    }
  }, [user]);

  const saveProfile = useMutation({
    mutationFn: () =>
      devtrackService.updateSettings({
        name: displayName.trim() || undefined,
        avatarUrl,
      }),
    onSuccess: async () => {
      await refreshUser();
      toast.success(
        t('settingsPage.toastProfileUpdatedTitle'),
        t('settingsPage.toastProfileUpdatedDesc'),
      );
    },
    onError: () => {
      toast.error(
        t('settingsPage.toastUpdateFailedTitle'),
        t('settingsPage.toastProfileSaveFailedDesc'),
      );
    },
  });

  const handleRandomizeAvatar = () => {
    const seed = `devtrack-${Math.random().toString(36).slice(2, 10)}`;
    setAvatarUrl(generateMultiavatarDataUri(seed));
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        setAvatarUrl(canvas.toDataURL('image/webp', 0.85));
        toast.info(
          t('settingsPage.toastPhotoReadyTitle'),
          t('settingsPage.toastPhotoReadyDesc'),
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const { data: ghProfile } = useQuery({
    queryKey: ['github', 'profile'],
    queryFn: () => devtrackService.getGitHubProfile(),
  });

  const { data: devices } = useQuery({
    queryKey: ['desktop', 'devices'],
    queryFn: () => devtrackService.listDevices(),
  });

  const { data: schedule } = useQuery({
    queryKey: ['schedules'],
    queryFn: () => devtrackService.getSchedule(),
  });

  useEffect(() => {
    if (schedule) {
      setEditableWindows(schedule.windows);
      setIdleMinutes(schedule.idleThresholdMinutes);
    }
  }, [schedule]);

  const saveSchedule = useMutation({
    mutationFn: () =>
      devtrackService.updateSchedule({
        idleThresholdMinutes: idleMinutes,
        windows: editableWindows,
      }),
    onSuccess: () => {
      toast.success(
        t('settingsPage.toastScheduleSavedTitle'),
        t('settingsPage.toastScheduleSavedDesc'),
      );
      void queryClient.invalidateQueries({ queryKey: ['schedules'] });
    },
    onError: () => {
      toast.error(
        t('settingsPage.toastSaveFailedTitle'),
        t('settingsPage.toastScheduleSaveFailedDesc'),
      );
    },
  });

  const { data: rules } = useQuery({
    queryKey: ['classifications'],
    queryFn: () => devtrackService.listClassifications(),
  });

  const connectGh = useMutation({
    mutationFn: () => devtrackService.connectGitHub(ghToken.trim()),
    onSuccess: () => {
      setGhToken('');
      toast.success(
        t('settingsPage.toastGhConnectedTitle'),
        t('settingsPage.toastGhConnectedDesc'),
      );
      void queryClient.invalidateQueries({ queryKey: ['github'] });
    },
    onError: () => {
      toast.error(
        t('settingsPage.toastGhConnectFailedTitle'),
        t('settingsPage.toastGhConnectFailedDesc'),
      );
    },
  });

  const disconnectGh = useMutation({
    mutationFn: () => devtrackService.disconnectGitHub(),
    onSuccess: () => {
      toast.info(
        t('settingsPage.toastGhDisconnectedTitle'),
        t('settingsPage.toastGhDisconnectedDesc'),
      );
      void queryClient.invalidateQueries({ queryKey: ['github'] });
    },
  });

  const registerDevice = useMutation({
    mutationFn: () => devtrackService.registerDevice(deviceName.trim()),
    onSuccess: (res) => {
      setIssuedDeviceToken(res.deviceToken);
      setCopiedToken(false);
      toast.success(
        t('settingsPage.toastDeviceRegisteredTitle'),
        t('settingsPage.toastDeviceRegisteredDesc'),
      );
      void queryClient.invalidateQueries({ queryKey: ['desktop', 'devices'] });
    },
  });

  const revokeDevice = useMutation({
    mutationFn: (id: string) => devtrackService.revokeDevice(id),
    onSuccess: () => {
      toast.info(
        t('settingsPage.toastDeviceRevokedTitle'),
        t('settingsPage.toastDeviceRevokedDesc'),
      );
      void queryClient.invalidateQueries({ queryKey: ['desktop', 'devices'] });
    },
  });

  const togglePause = useMutation({
    mutationFn: () =>
      schedule?.isPaused ? devtrackService.resumeSchedule() : devtrackService.pauseSchedule(),
    onSuccess: () => {
      toast.info(
        schedule?.isPaused
          ? t('settingsPage.toastTrackingResumedTitle')
          : t('settingsPage.toastTrackingPausedTitle'),
        schedule?.isPaused
          ? t('settingsPage.toastTrackingResumedDesc')
          : t('settingsPage.toastTrackingPausedDesc'),
      );
      void queryClient.invalidateQueries({ queryKey: ['schedules'] });
      void queryClient.invalidateQueries({ queryKey: ['desktop', 'status'] });
    },
  });

  const upsertRule = useMutation({
    mutationFn: () =>
      devtrackService.upsertClassification({
        kind: ruleKind,
        identifier: ruleIdentifier,
        displayName: ruleDisplayName || ruleIdentifier,
        classification: ruleClass,
      }),
    onSuccess: () => {
      setRuleIdentifier('');
      setRuleDisplayName('');
      toast.success(
        t('settingsPage.toastRuleSavedTitle'),
        t('settingsPage.toastRuleSavedDesc'),
      );
      void queryClient.invalidateQueries({ queryKey: ['classifications'] });
    },
  });

  const deleteRule = useMutation({
    mutationFn: (id: string) => devtrackService.deleteClassification(id),
    onSuccess: () => {
      toast.info(
        t('settingsPage.toastRuleRemovedTitle'),
        t('settingsPage.toastRuleRemovedDesc'),
      );
      void queryClient.invalidateQueries({ queryKey: ['classifications'] });
    },
  });

  const handleExport = async () => {
    const data = await devtrackService.exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `devtrack-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(
      t('settingsPage.toastExportDownloadedTitle'),
      t('settingsPage.toastExportDownloadedDesc'),
    );
  };

  const handleThemeSelect = (next: ThemePreference) => {
    setTheme(next);
    toast.info(t('theme.toastTitle', { theme: t(`theme.${next}`) }));
    void devtrackService.updateSettings({ theme: next }).catch(() => {});
  };

  const handleCopyToken = async () => {
    if (!issuedDeviceToken) return;
    await navigator.clipboard.writeText(issuedDeviceToken);
    setCopiedToken(true);
    toast.success(
      t('settingsPage.toastCopiedClipboardTitle'),
      t('settingsPage.toastCopiedClipboardDesc'),
    );
    window.setTimeout(() => setCopiedToken(false), 2500);
  };

  const scheduleSummary = useMemo(() => {
    const activeDays = editableWindows.filter((w) => w.enabled).length;
    const totalHours = editableWindows.reduce(
      (sum, w) => sum + getWindowDurationHours(w),
      0,
    );
    return { activeDays, totalHours: Math.round(totalHours * 10) / 10 };
  }, [editableWindows]);

  const filteredRules = useMemo(() => {
    const list = rules ?? [];
    const q = ruleSearch.trim().toLowerCase();
    return list.filter((r) => {
      if (ruleFilterKind !== 'all' && r.kind !== ruleFilterKind) return false;
      if (!q) return true;
      return (
        r.displayName.toLowerCase().includes(q) ||
        r.identifier.toLowerCase().includes(q) ||
        r.classification.toLowerCase().includes(q)
      );
    });
  }, [ruleFilterKind, ruleSearch, rules]);

  return (
    <div className="w-full space-y-6">
      <PageHeader
        kicker={t('pages.settings.kicker')}
        title={t('pages.settings.title')}
        description={t('pages.settings.description')}
      />

      {/* Obsidian Ember Sliding Pill Navbar */}
      <nav
        aria-label={t('settingsPage.navAriaLabel')}
        className="scrollbar-none flex w-full snap-x snap-mandatory items-center gap-1.5 overflow-x-auto rounded-2xl border border-border bg-card/85 p-1.5 shadow-xs"
      >
        {SETTINGS_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'relative flex flex-1 shrink-0 snap-start cursor-pointer items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors sm:px-4',
                active
                  ? 'text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {active ? (
                <motion.span
                  layoutId="settings-nav-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-primary to-primary/85 shadow-[0_6px_18px_-4px_rgba(255,113,51,0.5)]"
                />
              ) : null}
              <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" />
              <span className="relative z-10">{t(tab.labelKey)}</span>
            </button>
          );
        })}
      </nav>

      {/* Active Tab Content with Smooth Slide/Fade Transition */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="w-full space-y-6"
        >
        {activeTab === 'account' ? (
          <div className="divide-y divide-primary/20 rounded-2xl border border-border bg-card/90 px-4 py-2 shadow-xs sm:px-6">
            {/* Row 1: Profile */}
            <section
              id="profile"
              className="grid grid-cols-1 gap-6 py-6 lg:grid-cols-12"
            >
              <div className="lg:col-span-3">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Person className="h-4 w-4 text-primary" />
                  {t('pages.settings.account.profileTitle')}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t('pages.settings.account.profileSubtitle')}
                </p>
              </div>

              <div className="flex flex-col-reverse gap-6 sm:flex-row sm:items-start lg:col-span-9">
                <div className="flex-1 space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="settings-display-name"
                        className="text-xs font-medium text-muted-foreground"
                      >
                        {t('pages.settings.account.displayName')}
                      </label>
                      <Input
                        id="settings-display-name"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder={t('pages.settings.account.displayName')}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="settings-username"
                        className="text-xs font-medium text-muted-foreground"
                      >
                        {t('pages.settings.account.username')}
                      </label>
                      <Input
                        id="settings-username"
                        value={user?.username ? `@${user.username}` : ''}
                        disabled
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="settings-email"
                      className="text-xs font-medium text-muted-foreground"
                    >
                      {t('pages.settings.account.email')}
                    </label>
                    <Input id="settings-email" value={user?.email ?? ''} disabled />
                  </div>

                  <div className="pt-1">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => saveProfile.mutate()}
                      disabled={saveProfile.isPending}
                    >
                      {saveProfile.isPending ? t('common.saving') : t('pages.settings.account.saveProfile')}
                    </Button>
                  </div>
                </div>

                {/* Circular Avatar + Obsidian Ember Pill Actions */}
                <div className="flex shrink-0 flex-col items-center gap-3">
                  <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-primary/55 bg-elevated shadow-md shadow-primary/15">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={displayName || t('settingsPage.profileAvatarAlt')}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Person className="h-9 w-9 text-muted-foreground" />
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="cursor-pointer rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                    >
                      {t('pages.settings.account.editPhoto')}
                    </button>
                    <button
                      type="button"
                      onClick={handleRandomizeAvatar}
                      aria-label={t('settingsPage.randomizeAvatar')}
                      title={t('settingsPage.randomizeAvatar')}
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-border bg-elevated/60 text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Row 2: Appearance & Timezone */}
            <section
              id="appearance"
              className="grid grid-cols-1 gap-6 py-6 lg:grid-cols-12"
            >
              <div className="lg:col-span-3">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Display className="h-4 w-4 text-primary" />
                  {t('pages.settings.account.appearanceTitle')}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t('pages.settings.account.appearanceSubtitle')}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 lg:col-span-9">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {t('pages.settings.account.themeMode')}
                  </p>
                  <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-border bg-elevated/40 p-1">
                    {(
                      [
                        { value: 'system', labelKey: 'theme.system', icon: Display },
                        { value: 'dark', labelKey: 'theme.dark', icon: Moon },
                        { value: 'light', labelKey: 'theme.light', icon: Sun },
                      ] as const
                    ).map(({ value, labelKey, icon: Icon }) => {
                      const active = theme === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() => handleThemeSelect(value)}
                          className={cn(
                            'flex cursor-pointer items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-medium transition-all',
                            active
                              ? 'bg-primary text-primary-foreground shadow-xs'
                              : 'text-muted-foreground hover:text-foreground',
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          {t(labelKey)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {t('pages.settings.account.languageLabel')}
                  </p>
                  <AnimatedSelect
                    value={locale}
                    onChange={(next) => {
                      const nextLocale = next as Locale;
                      setLocale(nextLocale);
                      toast.info(
                        t('language.toastTitle', {
                          language: LOCALE_METADATA[nextLocale].nativeName,
                        }),
                        t('language.toastDesc'),
                        2200,
                      );
                    }}
                    options={SUPPORTED_LOCALES.map((code) => ({
                      value: code,
                      label:
                        LOCALE_METADATA[code].nativeName === LOCALE_METADATA[code].name
                          ? LOCALE_METADATA[code].nativeName
                          : `${LOCALE_METADATA[code].nativeName} (${LOCALE_METADATA[code].name})`,
                    }))}
                  />
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {t('settingsPage.timezoneLabel')}
                  </p>
                  <Input value={schedule?.timezone ?? 'Asia/Manila'} disabled />
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {t('settingsPage.weekStartsOnLabel')}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-elevated/40 p-1">
                    {([1, 0] as const).map((day) => (
                      <button
                        key={day}
                        type="button"
                        disabled={updateLifecyclePref.isPending}
                        onClick={() => updateLifecyclePref.mutate({ weekStartsOn: day })}
                        className={cn(
                          'cursor-pointer rounded-lg py-1.5 text-xs font-medium transition-all',
                          weekStartsOn === day
                            ? 'bg-primary text-primary-foreground shadow-xs'
                            : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {day === 1 ? t('settingsPage.dayMonday') : t('settingsPage.daySunday')}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Row 3: Activity & Idle Calibration Slider */}
            <section className="grid grid-cols-1 gap-6 py-6 lg:grid-cols-12">
              <div className="lg:col-span-3">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <CalendarClock className="h-4 w-4 text-primary" />
                  {t('settingsPage.idleCalibrationTitle')}
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {t('settingsPage.idleCalibrationSubtitle')}
                </p>
              </div>

              <div className="space-y-3 lg:col-span-9">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    {t('settingsPage.idleTimeoutPrefix')}{' '}
                    <strong className="font-mono text-foreground">
                      {t('settingsPage.idleMinutesValue', { minutes: idleMinutes })}
                    </strong>
                  </span>
                  <span className="rounded-full bg-primary px-2.5 py-0.5 font-mono text-[11px] font-semibold text-primary-foreground shadow-xs">
                    {idleMinutes}m
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={30}
                  value={idleMinutes}
                  onChange={(e) => setIdleMinutes(Number(e.target.value))}
                  aria-label={t('settingsPage.idleTimeoutAria')}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-elevated accent-primary"
                />
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    {IDLE_PRESETS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setIdleMinutes(m)}
                        className={cn(
                          'cursor-pointer rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors',
                          idleMinutes === m
                            ? 'border-primary bg-primary/15 text-primary'
                            : 'border-border bg-elevated/40 text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={saveSchedule.isPending}
                    onClick={() => saveSchedule.mutate()}
                  >
                    {saveSchedule.isPending
                      ? t('common.saving')
                      : t('pages.settings.account.saveCalibration')}
                  </Button>
                </div>
              </div>
            </section>
          </div>
        ) : null}

          {activeTab === 'integrations' ? (
            <>
              <Card id="github">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <LogoGithub className="h-4 w-4 text-primary" />
                    {t('settingsPage.githubTitle')}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {t('settingsPage.githubSubtitle')}
                  </CardDescription>
                </CardHeader>
        <CardContent className="space-y-4">
          {ghProfile?.connected ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-elevated/50 p-4">
              <div>
                <p className="text-sm font-medium text-foreground">
                  {t('settingsPage.githubConnectedAs', { username: ghProfile.username ?? '' })}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t('settingsPage.lastSyncedPrefix')}{' '}
                  {ghProfile.lastSyncedAt
                    ? new Date(ghProfile.lastSyncedAt).toLocaleString()
                    : t('settingsPage.neverSynced')}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={requestSync}
                  aria-disabled={isSyncing}
                  title={isSyncing ? t('settingsPage.syncInProgressTitle') : t('common.syncNow')}
                  className={isSyncing ? 'cursor-not-allowed opacity-60' : undefined}
                >
                  <ArrowsRotateRight
                    className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                  />
                  {isSyncing ? t('common.syncing') : t('common.syncNow')}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => disconnectGh.mutate()}
                >
                  {t('settingsPage.disconnect')}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/[0.06] p-3.5 text-xs">
                <div>
                  <p className="font-semibold text-foreground">
                    {t('settingsPage.githubOAuthRecommendedTitle')}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {t('settingsPage.githubOAuthRecommendedDesc')}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const directApi =
                      process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';
                    window.location.href = `${directApi}/auth/github`;
                  }}
                >
                  <LogoGithub className="h-3.5 w-3.5" />
                  {t('settingsPage.connectGithubOAuth')}
                </Button>
              </div>

              <div className="space-y-2 rounded-xl border border-[color:var(--warning)]/35 bg-[color:var(--warning)]/[0.06] p-3.5 text-xs">
                <p className="font-medium text-[color:var(--warning)]">
                  {t('settingsPage.manualPatPrefix')} <code>read:user</code>, <code>repo</code>
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {t('settingsPage.manualPatDesc')}
                </p>
                <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:items-center">
                  <Input
                    type="password"
                    placeholder={t('settingsPage.ghTokenPlaceholder')}
                    value={ghToken}
                    onChange={(e) => setGhToken(e.target.value)}
                    className="w-full sm:max-w-md sm:flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={ghToken.trim().length < 10 || connectGh.isPending}
                    onClick={() => connectGh.mutate()}
                    className="w-full sm:w-auto"
                  >
                    {t('settingsPage.connectPat')}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card id="devices">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Display className="h-4 w-4 text-[color:var(--success)]" />
            {t('settingsPage.devicesTitle')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <Input
              value={deviceName}
              onChange={(e) => setDeviceName(e.target.value)}
              placeholder={t('settingsPage.deviceNamePlaceholder')}
              className="w-full sm:max-w-xs"
            />
            <Button
              type="button"
              onClick={() => registerDevice.mutate()}
              disabled={!deviceName.trim() || registerDevice.isPending}
              className="w-full sm:w-auto"
            >
              <Plus className="h-4 w-4" /> {t('settingsPage.registerDevice')}
            </Button>
          </div>

          {issuedDeviceToken ? (
            <div className="rounded-xl border border-[color:var(--warning)]/40 bg-[color:var(--warning)]/12 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium text-[color:var(--warning)]">
                  {t('settingsPage.deviceTokenWarning')}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void handleCopyToken()}
                  className="h-7 gap-1.5 text-[11px]"
                >
                  {copiedToken ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[color:var(--success)]" />
                      {t('common.copied')}
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      {t('settingsPage.copyToken')}
                    </>
                  )}
                </Button>
              </div>
              <code className="mt-2 block break-all rounded-lg bg-elevated p-2.5 font-mono text-foreground">
                {issuedDeviceToken}
              </code>
            </div>
          ) : null}

          <div className="divide-y divide-border text-xs">
            {(devices ?? []).length === 0 ? (
              <p className="py-3 text-muted-foreground">{t('settingsPage.noDevices')}</p>
            ) : (
              (devices ?? []).map((d) => (
                <div
                  key={d.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[color:var(--success)]" />
                    <span className="font-medium text-foreground">{d.name}</span>
                    <Badge variant="outline">{d.platform}</Badge>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-[color:var(--danger)] hover:bg-[color:var(--danger)]/10 hover:text-[color:var(--danger)]"
                    onClick={() => revokeDevice.mutate(d.id)}
                  >
                    {t('settingsPage.security.revoke')}
                  </Button>
                </div>
              ))
            )}
          </div>

          <div className="space-y-2.5 rounded-xl border border-border bg-elevated/40 p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-foreground">
                {t('settingsPage.bridgeTitle')}
              </p>
              <Badge
                variant={
                  bridgeStatus === 'paired'
                    ? 'productive'
                    : bridgeStatus === 'invalid_secret'
                      ? 'distracting'
                      : 'neutral'
                }
              >
                {bridgeStatus === 'paired'
                  ? t('settingsPage.bridgePaired')
                  : bridgeStatus === 'invalid_secret'
                    ? t('settingsPage.bridgeInvalidSecret')
                    : bridgeStatus === 'blocked_or_offline'
                      ? t('settingsPage.bridgeOffline')
                      : t('settingsPage.bridgeUnpaired')}
              </Badge>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input
                type="password"
                value={bridgeSecretInput}
                onChange={(e) => setBridgeSecretInput(e.target.value)}
                placeholder={t('settingsPage.bridgePlaceholder')}
                className="w-full font-mono text-xs sm:max-w-md sm:flex-1"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={verifyingBridge}
                onClick={() => void handleVerifyBridge()}
                className="w-full sm:w-auto"
              >
                {verifyingBridge
                  ? t('settingsPage.verifyingBridge')
                  : t('settingsPage.saveVerifyBridge')}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
            </>
          ) : null}

          {activeTab === 'security' ? (
            <div className="space-y-6">
              <PasskeysCard />
              <SecuritySessionsCard />
            </div>
          ) : null}

          {activeTab === 'tracking' ? (
            <>
      <Card id="schedule">
        <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarClock className="h-4 w-4 text-primary" />
              {t('settingsPage.workingScheduleTitle', {
                timezone: schedule?.timezone ?? 'Asia/Manila',
              })}
            </CardTitle>
            <Badge variant="outline" className="font-mono text-[11px]">
              {t('settingsPage.scheduleSummaryBadge', {
                days: scheduleSummary.activeDays,
                hours: scheduleSummary.totalHours,
              })}
            </Badge>
            {schedule?.isPaused ? (
              <Badge variant="idle">{t('settingsPage.badgePaused')}</Badge>
            ) : (
              <Badge variant="productive">{t('common.active')}</Badge>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => togglePause.mutate()}>
              {schedule?.isPaused ? (
                <>
                  <Play className="h-3.5 w-3.5" /> {t('settingsPage.resumeTracking')}
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5" /> {t('settingsPage.pauseTracking')}
                </>
              )}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => saveSchedule.mutate()}
              disabled={saveSchedule.isPending || editableWindows.length === 0}
            >
              {saveSchedule.isPending ? t('common.saving') : t('settingsPage.saveSchedule')}
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="space-y-3 rounded-xl border border-border bg-elevated/45 p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground">
                  {t('settingsPage.idleThresholdTitle')}
                </span>
                <Badge variant="default" className="font-mono">
                  {t('settingsPage.idleMinBadge', { minutes: idleMinutes })}
                </Badge>
              </div>
              <div className="flex items-center gap-1.5">
                {IDLE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setIdleMinutes(preset)}
                    className={cn(
                      'cursor-pointer rounded-md border px-2 py-1 font-mono text-[11px] font-medium transition-colors',
                      idleMinutes === preset
                        ? 'border-primary bg-primary/15 text-primary'
                        : 'border-border bg-card text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {preset}m
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                type="range"
                min={1}
                max={60}
                value={idleMinutes}
                onChange={(e) => setIdleMinutes(Number(e.target.value))}
                aria-label={t('settingsPage.idleSliderAria')}
                className="h-1.5 flex-1 cursor-pointer accent-[#FF7133]"
              />
              <Input
                type="number"
                min={1}
                max={60}
                value={idleMinutes}
                onChange={(e) =>
                  setIdleMinutes(Math.max(1, Math.min(60, Number(e.target.value) || 5)))
                }
                className="h-8 w-20 font-mono text-xs"
              />
            </div>

            <p className="text-[11px] text-muted-foreground">
              {t('settingsPage.idleThresholdDesc', { minutes: idleMinutes })}
            </p>
          </div>

          <div className="space-y-2 text-xs">
            {editableWindows.map((w, idx) => {
              const startMin = parseTimeToMinutes(w.startTime);
              const endMin = parseTimeToMinutes(w.endTime);
              const leftPct = Math.max(0, Math.min(100, (startMin / 1440) * 100));
              const widthPct = Math.max(
                0,
                Math.min(100 - leftPct, ((endMin - startMin) / 1440) * 100),
              );
              const durationHours = getWindowDurationHours(w);
              const dayLabel = t(`settingsPage.weekday_${w.day.toLowerCase()}`);

              return (
                <div
                  key={w.day}
                  className={cn(
                    'flex flex-col gap-3 rounded-xl border p-3 transition-colors sm:flex-row sm:items-center sm:justify-between',
                    w.enabled
                      ? 'border-border bg-elevated/35 hover:border-primary/40'
                      : 'border-border/60 bg-background/40 opacity-75',
                  )}
                >
                  <div className="flex items-center justify-between gap-3 sm:justify-start">
                    <div className="flex items-center gap-3">
                      <EmberSwitch
                        checked={w.enabled}
                        label={t('settingsPage.toggleDayAria', { day: dayLabel })}
                        onChange={(checked) => {
                          const next = [...editableWindows];
                          next[idx] = {
                            ...w,
                            enabled: checked,
                            startTime: checked ? w.startTime ?? '09:00' : null,
                            endTime: checked ? w.endTime ?? '18:00' : null,
                          };
                          setEditableWindows(next);
                        }}
                      />
                      <span className="w-24 font-semibold capitalize text-foreground">
                        {dayLabel}
                      </span>
                    </div>
                    {w.enabled ? (
                      <span className="rounded-md bg-primary/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-primary sm:hidden">
                        {durationHours}h
                      </span>
                    ) : null}
                  </div>

                  <div className="hidden flex-1 items-center gap-3 px-2 md:flex">
                    <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-elevated">
                      {w.enabled && widthPct > 0 ? (
                        <div
                          className="absolute inset-y-0 rounded-full bg-gradient-to-r from-primary/80 to-primary transition-all duration-300"
                          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        />
                      ) : null}
                    </div>
                    <span className="w-10 text-right font-mono text-[11px] text-muted-foreground">
                      {w.enabled ? `${durationHours}h` : '—'}
                    </span>
                  </div>

                  {w.enabled ? (
                    <div className="flex w-full items-center gap-2 sm:w-auto">
                      <TimePicker
                        value={w.startTime ?? '09:00'}
                        ariaLabel={t('settingsPage.startTimeAria', { day: dayLabel })}
                        onChange={(val) => {
                          const next = [...editableWindows];
                          next[idx] = { ...w, startTime: val };
                          setEditableWindows(next);
                        }}
                        className="flex-1 sm:w-28 sm:flex-none"
                      />
                      <span className="shrink-0 text-muted-foreground">
                        {t('settingsPage.timeTo')}
                      </span>
                      <TimePicker
                        value={w.endTime ?? '18:00'}
                        ariaLabel={t('settingsPage.endTimeAria', { day: dayLabel })}
                        onChange={(val) => {
                          const next = [...editableWindows];
                          next[idx] = { ...w, endTime: val };
                          setEditableWindows(next);
                        }}
                        className="flex-1 sm:w-28 sm:flex-none"
                      />
                    </div>
                  ) : (
                    <Badge variant="neutral" className="w-fit">
                      {t('common.disabled')}
                    </Badge>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card id="classifications">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <SlidersHorizontal className="h-4 w-4 text-primary" />
              {t('settingsPage.classificationsTitle')}
            </CardTitle>
            <Badge variant="outline" className="font-mono text-[11px]">
              {t('settingsPage.rulesCountBadge', { count: (rules ?? []).length })}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-elevated/25 p-3">
            <div className="text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">
                {t('settingsPage.starterRulePacksTitle')}
              </span>{' '}
              {t('settingsPage.starterRulePacksDesc')}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'fullstack', labelKey: 'settingsPage.packFullstack' },
                  { id: 'frontend-design', labelKey: 'settingsPage.packFrontend' },
                  { id: 'data-ml', labelKey: 'settingsPage.packDataMl' },
                  { id: 'deep-focus-strict', labelKey: 'settingsPage.packDeepFocus' },
                ] as const
              ).map((pack) => {
                const packLabel = t(pack.labelKey);
                return (
                  <Button
                    key={pack.id}
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={async () => {
                      try {
                        const res = await devtrackService.applyRulePack(pack.id);
                        await queryClient.invalidateQueries({ queryKey: ['classifications'] });
                        toast.success(
                          t('settingsPage.toastPackAppliedTitle'),
                          t('settingsPage.toastPackAppliedDesc', {
                            label: packLabel,
                            count: res.appliedCount,
                          }),
                        );
                      } catch (err) {
                        toast.error(
                          t('settingsPage.toastPackFailedTitle'),
                          err instanceof Error
                            ? err.message
                            : t('settingsPage.toastPackFailedDesc'),
                        );
                      }
                    }}
                  >
                    + {packLabel}
                  </Button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-border bg-elevated/35 p-3 sm:grid-cols-2 lg:grid-cols-5">
            <AnimatedSelect
              value={ruleKind}
              onChange={(val) => setRuleKind(val as 'app' | 'domain')}
              options={[
                { value: 'app', label: t('settingsPage.kindApp') },
                { value: 'domain', label: t('settingsPage.kindDomain') },
              ]}
              className="w-full"
              ariaLabel={t('settingsPage.ruleKindAria')}
            />
            <Input
              placeholder={ruleKind === 'app' ? 'discord.exe' : 'facebook.com'}
              value={ruleIdentifier}
              onChange={(e) => setRuleIdentifier(e.target.value)}
              className="w-full"
            />
            <Input
              placeholder={t('settingsPage.ruleDisplayNamePlaceholder')}
              value={ruleDisplayName}
              onChange={(e) => setRuleDisplayName(e.target.value)}
              className="w-full"
            />
            <AnimatedSelect
              value={ruleClass}
              onChange={(val) => setRuleClass(val as ActivityClassification)}
              options={[
                { value: 'productive', label: t('settingsPage.classProductive') },
                { value: 'neutral', label: t('settingsPage.classNeutral') },
                { value: 'distracting', label: t('settingsPage.classDistracting') },
              ]}
              className="w-full"
              ariaLabel={t('settingsPage.classificationAria')}
            />
            <Button
              type="button"
              disabled={!ruleIdentifier.trim() || upsertRule.isPending}
              onClick={() => upsertRule.mutate()}
              className="w-full sm:col-span-2 lg:col-span-1"
            >
              <Plus className="h-4 w-4" />
              {t('settingsPage.saveRule')}
            </Button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={ruleSearch}
                onChange={(e) => setRuleSearch(e.target.value)}
                placeholder={t('settingsPage.filterRulesPlaceholder')}
                className="h-9 pl-9 text-xs"
              />
            </div>
            <div className="flex items-center gap-1.5">
              {(['all', 'app', 'domain'] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setRuleFilterKind(kind)}
                  className={cn(
                    'cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium capitalize transition-colors',
                    ruleFilterKind === kind
                      ? 'border-primary bg-primary/14 text-primary'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground',
                  )}
                >
                  {kind === 'all'
                    ? t('settingsPage.filterAll')
                    : kind === 'app'
                      ? t('settingsPage.filterApps')
                      : t('settingsPage.filterDomains')}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-border text-xs">
            {filteredRules.length === 0 ? (
              <p className="py-6 text-center text-muted-foreground">
                {t('settingsPage.noMatchingRules')}
              </p>
            ) : (
              filteredRules.map((r) => (
                <div
                  key={r._id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-2.5 sm:items-center">
                    <Badge variant="outline" className="mt-0.5 shrink-0 sm:mt-0">
                      {r.kind}
                    </Badge>
                    <div className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-2">
                      <p className="truncate font-medium text-foreground">{r.displayName}</p>
                      <p className="truncate font-mono text-[11px] text-muted-foreground">
                        ({r.identifier})
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center justify-between gap-2 pl-12 sm:justify-end sm:pl-0">
                    <Badge
                      variant={
                        r.classification === 'productive'
                          ? 'productive'
                          : r.classification === 'distracting'
                            ? 'distracting'
                            : 'neutral'
                      }
                    >
                      {r.classification}
                    </Badge>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={t('settingsPage.deleteRuleAria', { name: r.displayName })}
                      onClick={() => deleteRule.mutate(r._id)}
                    >
                      <TrashBin className="h-3.5 w-3.5 text-[color:var(--danger)]" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
            </>
          ) : null}

          {activeTab === 'privacy' ? (
            <>
      <Card id="privacy">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-4 w-4 text-primary" />
            {t('settingsPage.dataLifecycleTitle')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 rounded-xl border border-border bg-elevated/40 p-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-foreground">
                {t('settingsPage.calendarWeekStartTitle')}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {t('settingsPage.calendarWeekStartDesc')}
              </p>
              <div className="flex gap-1.5 pt-1">
                {([1, 0] as const).map((day) => (
                  <Button
                    key={day}
                    type="button"
                    size="sm"
                    variant={weekStartsOn === day ? 'default' : 'outline'}
                    disabled={updateLifecyclePref.isPending}
                    onClick={() => updateLifecyclePref.mutate({ weekStartsOn: day })}
                  >
                    {day === 1 ? t('settingsPage.dayMonday') : t('settingsPage.daySunday')}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-foreground">
                {t('settingsPage.rawRetentionTitle')}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {t('settingsPage.rawRetentionDesc')}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {([90, 180, 365, 0] as const).map((days) => (
                  <Button
                    key={days}
                    type="button"
                    size="sm"
                    variant={rawRetentionDays === days ? 'default' : 'outline'}
                    disabled={updateLifecyclePref.isPending}
                    onClick={() => updateLifecyclePref.mutate({ rawSegmentRetentionDays: days })}
                  >
                    {days === 0 ? t('settingsPage.forever') : `${days}d`}
                  </Button>
                ))}
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={compacting || rawRetentionDays === 0}
                  onClick={() => void handleCompactNow()}
                >
                  {compacting ? t('settingsPage.compacting') : t('settingsPage.compactNow')}
                </Button>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            <Link
              href="/privacy"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-4 text-xs font-semibold text-primary transition-colors hover:bg-primary/15 sm:w-auto"
            >
              <ShieldCheck className="h-4 w-4" /> {t('settingsPage.openPrivacyCenter')}
            </Link>
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleExport()}
              className="w-full sm:w-auto"
            >
              <ArrowDownToLine className="h-4 w-4" /> {t('settingsPage.exportAllJson')}
            </Button>
            {(['segments', 'commits', 'journal', 'projects'] as const).map((dataset) => (
              <a
                key={dataset}
                href={`/api/v1/settings/export/csv?dataset=${dataset}`}
                download
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-foreground transition-colors hover:bg-elevated sm:w-auto"
              >
                <ArrowDownToLine className="h-3.5 w-3.5 text-muted-foreground" />
                {t('settingsPage.csvLink', { dataset })}
              </a>
            ))}
            <Button
              type="button"
              variant="destructive"
              className="w-full sm:w-auto"
              onClick={() => {
                void devtrackService.clearDesktopHistory().then(() => {
                  toast.info(
                    t('settingsPage.toastHistoryClearedTitle'),
                    t('settingsPage.toastHistoryClearedDesc'),
                  );
                });
              }}
            >
              {t('settingsPage.clearDesktopHistory')}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Legal & Agreements */}
      <Card id="legal">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-primary" />
              {t('settingsPage.legalTitle')}
            </CardTitle>
            {settingsData?.preferences?.trackingConsentAcceptedAt ? (
              <Badge variant="productive" className="font-mono text-[11px]">
                {t('settingsPage.agreedBadge', {
                  version: settingsData.preferences.trackingConsentVersion ?? '1.0',
                  date: new Date(
                    settingsData.preferences.trackingConsentAcceptedAt,
                  ).toLocaleDateString(),
                })}
              </Badge>
            ) : (
              <Button
                type="button"
                size="sm"
                disabled={updateLifecyclePref.isPending}
                onClick={() =>
                  updateLifecyclePref.mutate({
                    acceptTrackingConsent: true,
                    trackingConsentVersion: '1.0',
                  })
                }
              >
                {t('settingsPage.confirmAgreementBtn')}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href="/privacy-policy"
            className="flex flex-col justify-between gap-1 rounded-xl border border-border bg-elevated/35 p-3.5 text-xs transition-colors hover:border-primary/50 hover:bg-elevated/60"
          >
            <span className="font-semibold text-foreground">{t('auth.privacyPolicy')}</span>
            <span className="text-muted-foreground">
              {t('settingsPage.legalPrivacyPolicyDesc')}
            </span>
          </Link>
          <Link
            href="/terms"
            className="flex flex-col justify-between gap-1 rounded-xl border border-border bg-elevated/35 p-3.5 text-xs transition-colors hover:border-primary/50 hover:bg-elevated/60"
          >
            <span className="font-semibold text-foreground">{t('auth.termsOfService')}</span>
            <span className="text-muted-foreground">{t('settingsPage.legalTermsDesc')}</span>
          </Link>
          <Link
            href="/privacy"
            className="flex flex-col justify-between gap-1 rounded-xl border border-border bg-elevated/35 p-3.5 text-xs transition-colors hover:border-primary/50 hover:bg-elevated/60"
          >
            <span className="font-semibold text-foreground">{t('pages.privacy.title')}</span>
            <span className="text-muted-foreground">
              {t('settingsPage.legalPrivacyCenterDesc')}
            </span>
          </Link>
        </CardContent>
      </Card>
            </>
          ) : null}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
