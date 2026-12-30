'use client';

import Link from 'next/link';
import { Lock, ShieldCheck } from 'lucide-react';
import { BackButton } from '@/components/shared/back-button';
import { DevTrackLogo } from '@/components/shared/devtrack-logo';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useI18n } from '@/providers/i18n-provider';

const SECTION_KEYS = [
  {
    titleKey: 'legal.privacy.section1Title',
    itemKeys: [
      'legal.privacy.section1Item1',
      'legal.privacy.section1Item2',
      'legal.privacy.section1Item3',
    ],
  },
  {
    titleKey: 'legal.privacy.section2Title',
    itemKeys: [
      'legal.privacy.section2Item1',
      'legal.privacy.section2Item2',
      'legal.privacy.section2Item3',
      'legal.privacy.section2Item4',
      'legal.privacy.section2Item5',
    ],
  },
  {
    titleKey: 'legal.privacy.section3Title',
    itemKeys: [
      'legal.privacy.section3Item1',
      'legal.privacy.section3Item2',
      'legal.privacy.section3Item3',
    ],
  },
  {
    titleKey: 'legal.privacy.section4Title',
    itemKeys: [
      'legal.privacy.section4Item1',
      'legal.privacy.section4Item2',
      'legal.privacy.section4Item3',
    ],
  },
] as const;

export function PrivacyPolicyContent() {
  const { t } = useI18n();

  return (
    <main className="mx-auto min-h-screen w-full max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
        <div className="flex items-center gap-3">
          <BackButton
            useHistory
            href="/settings#privacy"
            label={t('pages.privacyPolicy.backLabel')}
          />
          <Link href="/" className="h-9 w-9 shrink-0">
            <DevTrackLogo variant="badge" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                {t('pages.privacyPolicy.title')}
              </h1>
              <Badge variant="outline" className="font-mono text-[10px]">
                {t('legal.version')}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {t('pages.privacyPolicy.lastUpdated')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link
            href="/terms"
            className="rounded-lg border border-border bg-card px-3 py-1.5 font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
          >
            {t('pages.privacyPolicy.termsLink')}
          </Link>
        </div>
      </div>

      <Card className="border-primary/30 bg-primary/[0.04]">
        <CardContent className="flex items-start gap-3 p-4 text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p className="leading-relaxed">
            {t('legal.privacy.introBeforeLink')}{' '}
            <Link href="/privacy" className="font-semibold text-primary hover:underline">
              {t('pages.privacy.title')}
            </Link>
            .
          </p>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {SECTION_KEYS.map((section) => (
          <Card key={section.titleKey}>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Lock className="h-4 w-4 text-primary" />
                {t(section.titleKey)}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {section.itemKeys.map((itemKey) => (
                  <li key={itemKey} className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    <span>{t(itemKey)}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-5 text-xs text-muted-foreground">
        <span>{t('legal.footerTagline')}</span>
        <div className="flex items-center gap-4">
          <Link href="/terms" className="hover:text-primary hover:underline">
            {t('pages.privacyPolicy.termsLink')}
          </Link>
          <Link href="/login" className="hover:text-primary hover:underline">
            {t('auth.signIn')}
          </Link>
          <Link href="/register" className="hover:text-primary hover:underline">
            {t('auth.createAccount')}
          </Link>
        </div>
      </footer>
    </main>
  );
}
