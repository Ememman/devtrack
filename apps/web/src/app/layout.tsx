import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import { AppProviders } from '@/providers/app-providers';
// @ts-ignore Next.js provides the CSS module type declarations in the Next.js environment.
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-geist-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ||
  'https://devtrack-dun-gamma.vercel.app';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FAF6F1' },
    { media: '(prefers-color-scheme: dark)', color: '#0D0F14' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'DevTrack — Developer Journey & Productivity Analytics',
    template: '%s · DevTrack',
  },
  description:
    'Privacy-first personal developer analytics platform uniting 24/7 GitHub activity, CI/DORA metrics, opt-in VS Code & desktop focus telemetry, calendar deep work, and Monthly/Yearly Wrapped.',
  applicationName: 'DevTrack',
  keywords: [
    'DevTrack',
    'developer analytics',
    'GitHub activity tracker',
    'DORA metrics',
    'VS Code telemetry',
    'developer productivity',
    'privacy-first time tracking',
    'developer wrapped',
  ],
  authors: [{ name: 'James Emmanuel Mendoza', url: 'https://github.com/Ememman' }],
  creator: 'James Emmanuel Mendoza',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: 'DevTrack',
    title: 'DevTrack — Developer Journey & Productivity Analytics',
    description:
      'Track what you build, how you focus, and how you evolve as a developer — 100% opt-in, locally redacted, zero surveillance.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'DevTrack — Developer Journey & Productivity Analytics',
    description:
      'Privacy-first 24/7 GitHub activity, CI/DORA metrics, focus sessions, and Developer Wrapped.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var stored = localStorage.getItem('devtrack_theme');
    var mode = stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system';
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var resolved = mode === 'system' ? (prefersDark ? 'dark' : 'light') : mode;
    document.documentElement.classList.toggle('dark', resolved === 'dark');
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} min-h-screen bg-background font-sans text-foreground antialiased`}
      >
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
