'use client';

import { ArrowDownToLine, ShieldCheck, TrashBin } from '@gravity-ui/icons';
import { CheckCircle2, EyeOff, Keyboard, Lock, ShieldAlert, XCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/use-auth';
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
  const { logout } = useAuth();
  const toast = useToast();
  const [confirmDeleteText, setConfirmDeleteText] = useState('');
  const [deleting, setDeleting] = useState(false);

  const handleExport = async () => {
    const data = await devtrackService.exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `devtrack-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Export downloaded', 'Your full DevTrack JSON archive is ready.');
  };

  const handlePermanentDelete = async () => {
    if (confirmDeleteText.trim() !== 'DELETE') return;
    setDeleting(true);
    try {
      await devtrackService.deleteAccount();
      authStorage.clear();
      await logout().catch(() => {});
      toast.info('Account permanently deleted', 'All your DevTrack data has been erased.');
      router.replace('/register');
    } catch {
      toast.error('Deletion failed', 'Could not delete your account. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <PageHeader
        title="Privacy Center"
        description="Complete transparency over what DevTrack collects, local on-device redaction protections, and full data control."
      />

      {/* What is vs is never collected */}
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

      {/* Built-in On-Device Protections */}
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

      {/* Data Export & Permanent Account Deletion */}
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
          <div className="flex flex-wrap gap-2.5">
            <Button type="button" variant="outline" onClick={() => void handleExport()}>
              <ArrowDownToLine className="h-4 w-4" />
              Export All Data (JSON)
            </Button>
          </div>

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
