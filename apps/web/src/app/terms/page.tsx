import type { Metadata } from 'next';
import Link from 'next/link';
import { FileText, Scale, Settings } from 'lucide-react';
import { BackButton } from '@/components/shared/back-button';
import { DevTrackLogo } from '@/components/shared/devtrack-logo';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Terms of Service — DevTrack',
  description:
    'Terms governing your use of the DevTrack web dashboard, Electron companion, and browser extension.',
};

const SECTIONS = [
  {
    title: '1. Acceptance of Terms',
    items: [
      'By creating a DevTrack account, signing in with Google or GitHub, installing the Electron Desktop Companion, or loading the Chrome/Edge Browser Extension, you agree to these Terms of Service and our Privacy Policy.',
    ],
  },
  {
    title: '2. Personal Analytics — Not Employee Surveillance',
    items: [
      'DevTrack is strictly a personal developer productivity and self-tracking platform.',
      'You agree never to install or operate the DevTrack Desktop Companion or Browser Extension on any machine without the explicit, informed consent of the device’s primary user.',
    ],
  },
  {
    title: '3. Account Security & Credentials',
    items: [
      'You are responsible for safeguarding your account password, 2FA recovery codes, Personal Access Tokens (dt_pat_*), Desktop Device Tokens, and local bridge pairing secrets.',
      'You can immediately revoke any active web session, desktop device, or API key from Settings → Security & Devices.',
    ],
  },
  {
    title: '4. Third-Party Integrations & Public Share Links',
    items: [
      'Connecting GitHub or Google OAuth is optional and governed by those providers’ respective terms.',
      'Creating a public Wrapped share link generates an expiring read-only URL (with private repositories masked by default). Anyone with the URL can view the sanitized snapshot until it expires or you revoke it.',
    ],
  },
  {
    title: '5. Availability & Account Termination',
    items: [
      'DevTrack is provided "AS IS" without warranty of uninterrupted availability. Free-tier hosted API instances may experience brief cold-start delays.',
      'You may stop using DevTrack and permanently erase all live records at any time from Privacy Center → Danger Zone.',
    ],
  },
];

export default function TermsOfServicePage() {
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
                Terms of Service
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
            href="/privacy-policy"
            className="rounded-lg border border-border bg-card px-3 py-1.5 font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
          >
            Privacy Policy
          </Link>
        </div>
      </div>

      <Card className="border-primary/30 bg-primary/[0.04]">
        <CardContent className="flex items-start gap-3 p-4 text-xs text-muted-foreground">
          <Scale className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p className="leading-relaxed">
            Please read these terms carefully alongside our{' '}
            <Link href="/privacy-policy" className="font-semibold text-primary hover:underline">
              Privacy Policy
            </Link>
            . By using DevTrack, you confirm that you are tracking your own devices and authorized repositories only.
          </p>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {SECTIONS.map((section) => (
          <Card key={section.title}>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4 text-primary" />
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
          <Link href="/privacy-policy" className="hover:text-primary hover:underline">
            Privacy Policy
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
