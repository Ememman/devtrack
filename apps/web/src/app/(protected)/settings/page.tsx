'use client';

import type { ActivityClassification } from '@devtrack/shared-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Download,
  Github,
  Laptop,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { devtrackService } from '@/services/devtrack.service';

export default function SettingsPage() {
  const queryClient = useQueryClient();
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

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Settings"
        description="Manage GitHub 24/7 sync, Electron companion devices, application classifications, working schedule, and privacy controls."
      />

      {feedback ? (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-400">
          {feedback}
        </div>
      ) : null}

      {/* GitHub Connection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Github className="h-4 w-4 text-sky-400" />
            GitHub Integration (24/7 Independent)
          </CardTitle>
          <CardDescription>
            Connect with a GitHub Personal Access Token (repo + read:user scopes). Stored encrypted with AES-256-GCM on the server.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {ghProfile?.connected ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/60 bg-background/60 p-4">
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
                  <RefreshCw className={`h-3.5 w-3.5 ${syncGh.isPending ? 'animate-spin' : ''}`} />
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
            <div className="flex flex-wrap gap-3">
              <Input
                type="password"
                placeholder="ghp_... (GitHub Personal Access Token)"
                value={ghToken}
                onChange={(e) => setGhToken(e.target.value)}
                className="max-w-md flex-1"
              />
              <Button
                type="button"
                disabled={ghToken.trim().length < 10 || connectGh.isPending}
                onClick={() => connectGh.mutate()}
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
            <Laptop className="h-4 w-4 text-emerald-400" />
            Desktop Companion &amp; Browser Extension Devices
          </CardTitle>
          <CardDescription>
            Register a Windows device token to authenticate your Electron companion (`apps/desktop`).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <Input
              value={deviceName}
              onChange={(e) => setDeviceName(e.target.value)}
              placeholder="Device name"
              className="max-w-xs"
            />
            <Button
              type="button"
              onClick={() => registerDevice.mutate()}
              disabled={!deviceName.trim() || registerDevice.isPending}
            >
              <Plus className="h-4 w-4" /> Register Device
            </Button>
          </div>

          {issuedDeviceToken ? (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
              <p className="font-medium text-amber-300">
                Copy this device token now (shown once) and paste it into the Electron Companion:
              </p>
              <code className="mt-1 block break-all rounded bg-black/40 p-2 font-mono text-foreground">
                {issuedDeviceToken}
              </code>
            </div>
          ) : null}

          <div className="divide-y divide-border/50 text-xs">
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

      {/* Working Schedule */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Desktop Working Schedule ({schedule?.timezone ?? 'Asia/Manila'})</CardTitle>
            <CardDescription>
              Idle threshold: {schedule?.idleThresholdMinutes ?? 5} minutes. Applies only to desktop &amp; browser tracking.
            </CardDescription>
          </div>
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
        </CardHeader>
        <CardContent className="divide-y divide-border/50 text-xs">
          {(schedule?.windows ?? []).map((w) => (
            <div key={w.day} className="flex items-center justify-between py-2">
              <span className="capitalize text-foreground">{w.day}</span>
              {w.enabled ? (
                <span className="font-mono text-emerald-400">
                  {w.startTime} – {w.endTime}
                </span>
              ) : (
                <Badge variant="neutral">Disabled</Badge>
              )}
            </div>
          ))}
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
          <div className="flex flex-wrap gap-2">
            <select
              value={ruleKind}
              onChange={(e) => setRuleKind(e.target.value as 'app' | 'domain')}
              className="h-10 rounded-lg border border-input bg-background px-3 text-xs"
            >
              <option value="app">Desktop App (.exe)</option>
              <option value="domain">Website Domain</option>
            </select>
            <Input
              placeholder={ruleKind === 'app' ? 'discord.exe' : 'facebook.com'}
              value={ruleIdentifier}
              onChange={(e) => setRuleIdentifier(e.target.value)}
              className="max-w-xs"
            />
            <Input
              placeholder="Display name"
              value={ruleDisplayName}
              onChange={(e) => setRuleDisplayName(e.target.value)}
              className="max-w-xs"
            />
            <select
              value={ruleClass}
              onChange={(e) => setRuleClass(e.target.value as ActivityClassification)}
              className="h-10 rounded-lg border border-input bg-background px-3 text-xs"
            >
              <option value="productive">Productive</option>
              <option value="neutral">Neutral</option>
              <option value="distracting">Distracting</option>
            </select>
            <Button
              type="button"
              disabled={!ruleIdentifier.trim()}
              onClick={() => upsertRule.mutate()}
            >
              Save Rule
            </Button>
          </div>

          <div className="divide-y divide-border/50 text-xs">
            {(rules ?? []).map((r) => (
              <div key={r._id} className="flex items-center justify-between py-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{r.kind}</Badge>
                  <span className="font-medium text-foreground">{r.displayName}</span>
                  <span className="font-mono text-muted-foreground">({r.identifier})</span>
                </div>
                <div className="flex items-center gap-2">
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
                    onClick={() => deleteRule.mutate(r._id)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-rose-400" />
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
            <Shield className="h-4 w-4 text-purple-400" />
            Privacy &amp; Data Controls
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button type="button" variant="outline" onClick={() => void handleExport()}>
            <Download className="h-4 w-4" /> Export All Data (JSON)
          </Button>
          <Button
            type="button"
            variant="destructive"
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
