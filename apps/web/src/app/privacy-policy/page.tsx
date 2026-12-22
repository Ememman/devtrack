import type { Metadata } from 'next';
import Link from 'next/link';
import { Lock, Settings, ShieldCheck } from 'lucide-react';
import { BackButton } from '@/components/shared/back-button';
import { DevTrackLogo } from '@/components/shared/devtrack-logo';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Privacy Policy — DevTrack',
  description:
    'How DevTrack collects, protects, retains, and deletes your personal developer analytics data.',
};

const SECTIONS = [
  {
    title: '1. Core Privacy Principles',
    items: [
      'Explicit Consent & Per-Feature Opt-In: Desktop activity tracking and browser-domain tracking remain off until you explicitly enable them in Privacy Center.',
      'Local-First Redaction: Sensitive apps (password managers, banking/OTP titles) and chat/email window titles are dropped or stripped locally in the Electron companion before syncing.',
      'Zero Content Surveillance: DevTrack never records source code, editor file contents, keystrokes, screenshots, clipboard data, webcam/microphone streams, or Incognito/InPrivate tabs.',
    ],
  },
  {
    title: '2. Data We Collect',
    items: [
      'Account & Authentication: Email, name, username, scrypt password hash, OAuth identifiers (GitHub/Google), AES-256-GCM encrypted TOTP 2FA secrets, active sessions, and SHA-256 hashed Personal Access Tokens.',
      'GitHub Metadata (Opt-In): Personal and user-collaborator repositories, commit metadata (SHA, title, timestamp), issues, pull requests, reviews, and contribution counts.',
      'Desktop Activity Metadata (Opt-In): Foreground Windows app name, executable identifier, redacted title, OS idle intervals, and duration during your configured working schedule.',
      'Browser Domain Metadata (Opt-In): Active tab hostname and duration strictly for domains explicitly listed in your allow-list.',
      'User-Authored Content: Projects, milestones, focus sessions, goals, developer journal entries, and Monthly/Yearly Wrapped snapshots.',
    ],
  },
  {
    title: '3. Storage, Retention & Compaction',
    items: [
      'Primary Storage: MongoDB Atlas (encrypted in transit and at rest), Render (NestJS API), and Vercel (Next.js web dashboard).',
      'Raw Segment Retention: Configurable in Settings & Privacy Center (90, 180 default, 365 days, or Forever). Older raw segments roll up into DailyProductivityRollup, enter a 7-day soft-delete grace window, and are then purged.',
      'Public Wrapped Share Links: Protected by 192-bit random tokens (SHA-256 hashed in DB), expire automatically (default 14 days), include X-Robots-Tag: noindex, nofollow, and mask private repository names by default.',
    ],
  },
  {
    title: '4. Your Rights & Full Cascade Deletion',
    items: [
      'Export Anytime: Download a complete JSON archive (schema v1.1) or formula-safe CSV datasets (segments, commits, journal, projects) from Settings or Privacy Center.',
      'Permanent Erasure: Deleting your account in Privacy Center immediately cascade-deletes every user-scoped MongoDB collection and clears auth cookies.',
      'Backup-Retention Note: Encrypted MongoDB Atlas point-in-time snapshots expire automatically according to the cluster backup window (typically 7–35 days) and are never restored for deleted accounts.',
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto min-h-screen w-full max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
        <div className="flex items-center gap-3">
          <Link href="/" className="h-9 w-9 shrink-0">
            <DevTrackLogo variant="badge" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Privacy Policy
              </h1>
              <Badge variant="outline" className="font-mono text-[10px]">
                v1.0
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Last updated: December 2026
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <BackButton useHistory href="/settings#privacy" label="Back" />
          <Link
            href="/settings#privacy"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 font-semibold text-primary-foreground shadow-sm shadow-primary/25 transition-opacity hover:opacity-90"
          >
            <Settings className="h-3.5 w-3.5" />
            Back to Settings
          </Link>
          <Link
            href="/privacy"
            className="rounded-lg border border-border bg-card px-3 py-1.5 font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
          >
            Privacy Center
          </Link>
          <Link
            href="/terms"
            className="rounded-lg border border-border bg-card px-3 py-1.5 font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
          >
            Terms of Service
          </Link>
        </div>
      </div>

      <Card className="border-primary/30 bg-primary/[0.04]">
        <CardContent className="flex items-start gap-3 p-4 text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p className="leading-relaxed">
            DevTrack is built for personal developer analytics. We do not sell your data, run third-party ad trackers, or inspect your source code. You can review your live consent settings, preview retention compaction, export all data, or permanently delete your account anytime in{' '}
            <Link href="/privacy" className="font-semibold text-primary hover:underline">
              Privacy Center
            </Link>
            .
          </p>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {SECTIONS.map((section) => (
          <Card key={section.title}>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Lock className="h-4 w-4 text-primary" />
                {section.title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {section.items.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-5 text-xs text-muted-foreground">
        <span>DevTrack — Personal Developer Journey &amp; Productivity Analytics</span>
        <div className="flex items-center gap-4">
          <Link href="/terms" className="hover:text-primary hover:underline">
            Terms of Service
          </Link>
          <Link href="/login" className="hover:text-primary hover:underline">
            Sign in
          </Link>
          <Link href="/register" className="hover:text-primary hover:underline">
            Create account
          </Link>
        </div>
      </footer>
    </main>
  );
}
