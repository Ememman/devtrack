'use client';

import Link from 'next/link';
import { FileText, Scale } from 'lucide-react';
import { BackButton } from '@/components/shared/back-button';
import { DevTrackLogo } from '@/components/shared/devtrack-logo';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useI18n } from '@/providers/i18n-provider';

const SECTION_KEYS = [
  {
    titleKey: 'legal.terms.section1Title',
    itemKeys: ['legal.terms.section1Item1'],
  },
  {
    titleKey: 'legal.terms.section2Title',
    itemKeys: ['legal.terms.section2Item1', 'legal.terms.section2Item2'],
  },
  {
    titleKey: 'legal.terms.section3Title',
    itemKeys: ['legal.terms.section3Item1', 'legal.terms.section3Item2'],
  },
  {
    titleKey: 'legal.terms.section4Title',
    itemKeys: ['legal.terms.section4Item1', 'legal.terms.section4Item2'],
  },
  {
    titleKey: 'legal.terms.section5Title',
    itemKeys: ['legal.terms.section5Item1', 'legal.terms.section5Item2'],
  },
] as const;

export function TermsContent() {
  const { t } = useI18n();

  return (
    <main className="mx-auto min-h-screen w-full max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
        <div className="flex items-center gap-3">
          <BackButton useHistory href="/settings#privacy" label={t('pages.terms.backLabel')} />
          <Link href="/" className="h-9 w-9 shrink-0">
            <DevTrackLogo variant="badge" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                {t('pages.terms.title')}
              </h1>
              <Badge variant="outline" className="font-mono text-[10px]">
                {t('legal.version')}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {t('pages.terms.lastUpdated')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Link
            href="/privacy-policy"
            className="rounded-lg border border-border bg-card px-3 py-1.5 font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
          >
            {t('pages.terms.privacyLink')}
          </Link>
        </div>
      </div>

      <Card className="border-primary/30 bg-primary/[0.04]">
        <CardContent className="flex items-start gap-3 p-4 text-xs text-muted-foreground">
          <Scale className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p className="leading-relaxed">
            {t('legal.terms.introBeforeLink')}{' '}
            <Link href="/privacy-policy" className="font-semibold text-primary hover:underline">
              {t('pages.terms.privacyLink')}
            </Link>
            {t('legal.terms.introAfterLink')}
          </p>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {SECTION_KEYS.map((section) => (
          <Card key={section.titleKey}>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4 text-primary" />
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
          <Link href="/privacy-policy" className="hover:text-primary hover:underline">
            {t('pages.terms.privacyLink')}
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
