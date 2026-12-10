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
  Sparkles,
  Sun,
  TrashBin,
} from '@gravity-ui/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { AnimatedSelect } from '@/components/ui/animated-select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/use-auth';
import { generateMultiavatarDataUri, resolveUserAvatar } from '@/lib/avatar';
import { useTheme, type ThemePreference } from '@/providers/theme-provider';
import { devtrackService } from '@/services/devtrack.service';

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const { user, refreshUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [displayName, setDisplayName] = useState(user?.name ?? '');
  const [avatarUrl, setAvatarUrl] = useState(
    resolveUserAvatar(user?.avatarUrl, user?.username ?? 'devtrack'),
  );
  const [editableWindows, setEditableWindows] = useState<DailyScheduleWindow[]>([]);
  const [idleMinutes, setIdleMinutes] = useState(5);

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
      setFeedback('Profile & avatar updated.');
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
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };
  const [ghToken, setGhToken] = useState('');
  const [deviceName, setDeviceName] = useState('Windows Workstation');
  const [issuedDeviceToken, setIssuedDeviceToken] = useState<string | null>(null);
  const [ruleKind, setRuleKind] = useState<'app' | 'domain'>('app');
  const [ruleIdentifier, setRuleIdentifier] = useState('');
  const [ruleDisplayName, setRuleDisplayName] = useState('');
  const [ruleClass, setRuleClass] = useState<ActivityClassification>('productive');
  const [feedback, setFeedback] = useState<string | null>(null);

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
      setFeedback('Working schedule & idle threshold saved.');
      void queryClient.invalidateQueries({ queryKey: ['schedules'] });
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
      setFeedback('GitHub account connected. You can now run a 24/7 sync.');
      void queryClient.invalidateQueries({ queryKey: ['github'] });
    },
  });

  const syncGh = useMutation({
    mutationFn: () => devtrackService.syncGitHub(),
    onSuccess: (res) => {
      setFeedback(`GitHub sync complete: ${res.recordsProcessed} records processed.`);
      void queryClient.invalidateQueries();
    },
  });

  const disconnectGh = useMutation({
    mutationFn: () => devtrackService.disconnectGitHub(),
    onSuccess: () => {
      setFeedback('GitHub account disconnected.');
      void queryClient.invalidateQueries({ queryKey: ['github'] });
    },
  });

  const registerDevice = useMutation({
    mutationFn: () => devtrackService.registerDevice(deviceName.trim()),
    onSuccess: (res) => {
      setIssuedDeviceToken(res.deviceToken);
      void queryClient.invalidateQueries({ queryKey: ['desktop', 'devices'] });
    },
  });

  const revokeDevice = useMutation({
    mutationFn: (id: string) => devtrackService.revokeDevice(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['desktop', 'devices'] }),
  });

  const togglePause = useMutation({
    mutationFn: () =>
      schedule?.isPaused ? devtrackService.resumeSchedule() : devtrackService.pauseSchedule(),
    onSuccess: () => {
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
      void queryClient.invalidateQueries({ queryKey: ['classifications'] });
    },
  });

  const deleteRule = useMutation({
    mutationFn: (id: string) => devtrackService.deleteClassification(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['classifications'] }),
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
  };

  const handleThemeSelect = (next: ThemePreference) => {
    setTheme(next);
    void devtrackService.updateSettings({ theme: next }).catch(() => {});
  };

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Settings"
        description="Manage appearance, GitHub 24/7 sync, Electron companion devices, application classifications, working schedule, and privacy controls."
      />

      {feedback ? (
        <div className="rounded-lg border border-[color:var(--success)]/35 bg-[color:var(--success)]/12 p-3 text-xs text-[color:var(--success)]">
          {feedback}
        </div>
      ) : null}

      {/* Profile & Avatar */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Person className="h-4 w-4 text-primary" />
            Profile &amp; Avatar
          </CardTitle>
          <CardDescription>
            Upload your own profile photo or generate a unique random avatar via Multiavatar.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-primary/50 bg-elevated shadow-md">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt={displayName || 'Profile avatar'}
                className="h-full w-full object-cover"
              />
            ) : (
              <Person className="h-8 w-8 text-muted-foreground" />
            )}
          </div>

          <div className="w-full flex-1 space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <Input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Display name"
                className="w-full sm:max-w-xs"
              />
              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleRandomizeAvatar}
                  className="w-full sm:w-auto"
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span className="truncate">Randomize</span>
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full sm:w-auto"
                >
                  Upload Photo
                </Button>
              </div>
              <Button
                type="button"
                onClick={() => saveProfile.mutate()}
                disabled={saveProfile.isPending}
                className="w-full sm:w-auto"
              >
                {saveProfile.isPending ? 'Saving...' : 'Save Profile'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Appearance & Theme */}
      <Card>
        <CardHeader>
          <CardTitle>Appearance — Obsidian Ember</CardTitle>
          <CardDescription>
            Follows your system theme by default and persists your preference locally and in your account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-3 sm:max-w-md">
            {(
              [
                { value: 'system', label: 'System', icon: Display },
                { value: 'dark', label: 'Dark', icon: Moon },
                { value: 'light', label: 'Light', icon: Sun },
              ] as const
            ).map(({ value, label, icon: Icon }) => {
              const active = theme === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => handleThemeSelect(value)}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-primary bg-primary/14 text-primary'
                      : 'border-border bg-elevated/50 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* GitHub Connection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LogoGithub className="h-4 w-4 text-primary" />
            GitHub Integration (24/7 Independent)
          </CardTitle>
          <CardDescription>
            Connect with a GitHub Personal Access Token (repo + read:user scopes). Stored encrypted with AES-256-GCM on the server.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {ghProfile?.connected ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-elevated/50 p-4">
              <div>
                <p className="text-sm font-medium text-foreground">
                  Connected as @{ghProfile.username}
                </p>
                <p className="text-xs text-muted-foreground">
                  Last synced:{' '}
                  {ghProfile.lastSyncedAt
                    ? new Date(ghProfile.lastSyncedAt).toLocaleString()
                    : 'Never'}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => syncGh.mutate()}
                  disabled={syncGh.isPending}
                >
                  <ArrowsRotateRight
                    className={`h-3.5 w-3.5 ${syncGh.isPending ? 'animate-spin' : ''}`}
                  />
                  Sync Now
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => disconnectGh.mutate()}
                >
                  Disconnect
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <Input
                type="password"
                placeholder="ghp_... (GitHub Personal Access Token)"
                value={ghToken}
                onChange={(e) => setGhToken(e.target.value)}
                className="w-full sm:max-w-md sm:flex-1"
              />
              <Button
                type="button"
                disabled={ghToken.trim().length < 10 || connectGh.isPending}
                onClick={() => connectGh.mutate()}
                className="w-full sm:w-auto"
              >
                Connect GitHub
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Desktop Companion Devices */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Display className="h-4 w-4 text-[color:var(--success)]" />
            Desktop Companion &amp; Browser Extension Devices
          </CardTitle>
          <CardDescription>
            Register a Windows device token to authenticate your Electron companion.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <Input
              value={deviceName}
              onChange={(e) => setDeviceName(e.target.value)}
              placeholder="Device name"
              className="w-full sm:max-w-xs"
            />
            <Button
              type="button"
              onClick={() => registerDevice.mutate()}
              disabled={!deviceName.trim() || registerDevice.isPending}
              className="w-full sm:w-auto"
            >
              <Plus className="h-4 w-4" /> Register Device
            </Button>
          </div>

          {issuedDeviceToken ? (
            <div className="rounded-lg border border-[color:var(--warning)]/40 bg-[color:var(--warning)]/12 p-3 text-xs">
              <p className="font-medium text-[color:var(--warning)]">
                Copy this device token now (shown once) and paste it into the Electron Companion:
              </p>
              <code className="mt-1 block break-all rounded bg-elevated p-2 font-mono text-foreground">
                {issuedDeviceToken}
              </code>
            </div>
          ) : null}

          <div className="divide-y divide-border text-xs">
            {(devices ?? []).map((d) => (
              <div key={d.id} className="flex items-center justify-between py-2.5">
                <div>
                  <span className="font-medium text-foreground">{d.name}</span>
                  <span className="ml-2 text-muted-foreground">({d.platform})</span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => revokeDevice.mutate(d.id)}
                >
                  Revoke
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Working Schedule Editor */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div>
            <CardTitle>Desktop Working Schedule ({schedule?.timezone ?? 'Asia/Manila'})</CardTitle>
            <CardDescription>
              Customize active days, working hours, and idle threshold. Applies only to desktop &amp; browser tracking (GitHub runs 24/7).
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => togglePause.mutate()}>
              {schedule?.isPaused ? (
                <>
                  <Play className="h-3.5 w-3.5" /> Resume Tracking
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5" /> Pause Tracking
                </>
              )}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => saveSchedule.mutate()}
              disabled={saveSchedule.isPending || editableWindows.length === 0}
            >
              {saveSchedule.isPending ? 'Saving...' : 'Save Schedule'}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-elevated/50 p-3 text-xs">
            <span className="font-medium text-foreground">Idle Detection Threshold (minutes):</span>
            <Input
              type="number"
              min={1}
              max={60}
              value={idleMinutes}
              onChange={(e) => setIdleMinutes(Math.max(1, Math.min(60, Number(e.target.value) || 5)))}
              className="h-8 w-20 text-xs"
            />
            <span className="text-muted-foreground">
              Idle time is never counted as productive or distracting.
            </span>
          </div>

          <div className="divide-y divide-border text-xs">
            {editableWindows.map((w, idx) => (
              <div
                key={w.day}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <label className="flex cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={w.enabled}
                    onChange={(e) => {
                      const next = [...editableWindows];
                      next[idx] = {
                        ...w,
                        enabled: e.target.checked,
                        startTime: e.target.checked ? w.startTime ?? '09:00' : null,
                        endTime: e.target.checked ? w.endTime ?? '18:00' : null,
                      };
                      setEditableWindows(next);
                    }}
                    className="h-4 w-4 accent-[#FF7133]"
                  />
                  <span className="w-24 capitalize font-medium text-foreground">{w.day}</span>
                </label>

                {w.enabled ? (
                  <div className="flex w-full items-center gap-2 sm:w-auto">
                    <Input
                      type="time"
                      value={w.startTime ?? '09:00'}
                      onChange={(e) => {
                        const next = [...editableWindows];
                        next[idx] = { ...w, startTime: e.target.value };
                        setEditableWindows(next);
                      }}
                      className="h-8 flex-1 font-mono text-xs sm:w-28 sm:flex-none"
                    />
                    <span className="shrink-0 text-muted-foreground">to</span>
                    <Input
                      type="time"
                      value={w.endTime ?? '18:00'}
                      onChange={(e) => {
                        const next = [...editableWindows];
                        next[idx] = { ...w, endTime: e.target.value };
                        setEditableWindows(next);
                      }}
                      className="h-8 flex-1 font-mono text-xs sm:w-28 sm:flex-none"
                    />
                  </div>
                ) : (
                  <Badge variant="neutral" className="w-fit">Disabled</Badge>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Classification Rules */}
      <Card>
        <CardHeader>
          <CardTitle>Application &amp; Website Classifications</CardTitle>
          <CardDescription>
            Customize whether apps (e.g., Discord, Spotify, VS Code) or domains (e.g., facebook.com, youtube.com) count as productive, neutral, or distracting.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <AnimatedSelect
              value={ruleKind}
              onChange={(val) => setRuleKind(val as 'app' | 'domain')}
              options={[
                { value: 'app', label: 'Desktop App (.exe)' },
                { value: 'domain', label: 'Website Domain' },
              ]}
              className="w-full"
              ariaLabel="Rule kind"
            />
            <Input
              placeholder={ruleKind === 'app' ? 'discord.exe' : 'facebook.com'}
              value={ruleIdentifier}
              onChange={(e) => setRuleIdentifier(e.target.value)}
              className="w-full"
            />
            <Input
              placeholder="Display name"
              value={ruleDisplayName}
              onChange={(e) => setRuleDisplayName(e.target.value)}
              className="w-full"
            />
            <AnimatedSelect
              value={ruleClass}
              onChange={(val) => setRuleClass(val as ActivityClassification)}
              options={[
                { value: 'productive', label: 'Productive' },
                { value: 'neutral', label: 'Neutral' },
                { value: 'distracting', label: 'Distracting' },
              ]}
              className="w-full"
              ariaLabel="Classification"
            />
            <Button
              type="button"
              disabled={!ruleIdentifier.trim()}
              onClick={() => upsertRule.mutate()}
              className="w-full sm:col-span-2 lg:col-span-1"
            >
              Save Rule
            </Button>
          </div>

          <div className="divide-y divide-border text-xs">
            {(rules ?? []).map((r) => (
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
                    aria-label={`Delete ${r.displayName} rule`}
                    onClick={() => deleteRule.mutate(r._id)}
                  >
                    <TrashBin className="h-3.5 w-3.5 text-[color:var(--danger)]" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Privacy & Data Export */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Privacy &amp; Data Controls
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleExport()}
            className="w-full sm:w-auto"
          >
            <ArrowDownToLine className="h-4 w-4" /> Export All Data (JSON)
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="w-full sm:w-auto"
            onClick={() => {
              void devtrackService.clearDesktopHistory().then(() => {
                setFeedback('Desktop & browser activity history cleared.');
              });
            }}
          >
            Clear Desktop Activity History
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
