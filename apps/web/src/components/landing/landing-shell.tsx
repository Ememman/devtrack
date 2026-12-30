'use client';

import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUp,
  Flame,
  Menu,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ScrollStage } from '@/components/landing/landing-interactive-sections';
import { GitHubIcon as Github, LinkedInIcon as Linkedin } from '@/components/shared/brand-icons';
import { DevTrackLogo } from '@/components/shared/devtrack-logo';
import { LanguageSwitcher } from '@/components/shared/language-switcher';
import { ThemeToggle } from '@/components/shared/theme-toggle';
import {
  DropdownMorph,
  GooeyPlusReveal,
  IconSwap,
} from '@/components/ui/craft-transitions';
import { useAuth } from '@/hooks/use-auth';
import { warmUpApi } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';

export interface LandingNavItem {
  id: 'home' | 'workflow' | 'features' | 'privacy' | 'ecosystem';
  href: string;
  label: string;
}

export function LandingShell({
  children,
  showBackToTopFab = true,
  fabActions,
}: {
  children: ReactNode;
  showBackToTopFab?: boolean;
  fabActions?: Array<{
    id: string;
    label: string;
    icon: ReactNode;
    onClick: () => void;
  }>;
}) {
  const pathname = usePathname();
  const { isAuthenticated } = useAuth();
  const { t } = useI18n();

  const [scrolled, setScrolled] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Quietly warm Render API in the background (deduplicated + cold-start retries, no banner)
  useEffect(() => {
    void warmUpApi();
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const navItems: LandingNavItem[] = useMemo(
    () => [
      { id: 'home', href: '/', label: t('landing.navHome') },
      { id: 'workflow', href: '/workflow', label: t('landing.navWorkflow') },
      { id: 'features', href: '/features', label: t('landing.navFeatures') },
      { id: 'privacy', href: '/privacy-architecture', label: t('landing.navPrivacy') },
      { id: 'ecosystem', href: '/ecosystem', label: t('landing.navEcosystem') },
    ],
    [t],
  );

  const defaultFabActions = useMemo(
    () => [
      {
        id: 'top',
        label: t('chrome.landing.backToTop'),
        icon: <ArrowUp className="h-3.5 w-3.5" />,
        onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }),
      },
      {
        id: 'features',
        label: t('landing.navFeatures'),
        icon: <Sparkles className="h-3.5 w-3.5" />,
        onClick: () => {
          window.location.href = '/features';
        },
      },
      {
        id: 'privacy',
        label: t('landing.navPrivacy'),
        icon: <ShieldCheck className="h-3.5 w-3.5" />,
        onClick: () => {
          window.location.href = '/privacy-architecture';
        },
      },
    ],
    [t],
  );

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-background text-foreground selection:bg-primary/25 selection:text-foreground">
      {/* Shared Floating Glassmorphic Header Navbar */}
      <header className="sticky top-0 z-50 w-full">
        <div
          className={cn(
            'mx-auto transition-all duration-300',
            scrolled ? 'max-w-7xl px-3 pt-2.5 sm:px-6' : 'max-w-full px-0 pt-0',
          )}
        >
          <div
            className={cn(
              'mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-2 px-3 transition-all duration-300 sm:h-16 sm:gap-3 sm:px-6 lg:px-8',
              scrolled
                ? 'dt-header-3d rounded-2xl border border-border/80 bg-card/90 backdrop-blur-xl dark:border-white/8'
                : 'border-b border-border/70 bg-background/85 backdrop-blur-xl',
            )}
          >
            {/* Brand Left */}
            <Link
              href="/"
              className="group flex shrink-0 items-center gap-2 focus-visible:outline-none sm:gap-2.5"
            >
              <div className="h-8 w-8 shrink-0 transition-transform duration-200 group-hover:scale-105">
                <DevTrackLogo variant="badge" animated />
              </div>
              <span className="text-sm font-bold leading-none tracking-tight whitespace-nowrap text-foreground sm:text-base">
                Dev<span className="text-primary">Track</span>
              </span>
            </Link>

            {/* Center 3D Recessed Tactile Dock Navigation */}
            <nav
              aria-label={t('chrome.landing.navAria')}
              onMouseLeave={() => setHoveredNav(null)}
              className="dt-nav-dock hidden items-center gap-1 rounded-full p-1.5 md:flex"
            >
              {navItems.map((item) => {
                const isActive = pathname === item.href;
                const isHovered = hoveredNav === item.id && !isActive;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    onMouseEnter={() => setHoveredNav(item.id)}
                    onFocus={() => setHoveredNav(item.id)}
                    onBlur={() => setHoveredNav(null)}
                    className={cn(
                      'dt-nav-item relative inline-flex items-center justify-center rounded-full px-4 py-1.5 text-xs font-semibold select-none',
                      isActive
                        ? 'text-[#A63206] dark:text-[#FF8D5A]'
                        : isHovered
                          ? 'text-foreground'
                          : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {isActive ? (
                      <motion.span
                        layoutId="landing-nav-active"
                        transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                        className="dt-nav-pill-active absolute inset-0 rounded-full"
                      />
                    ) : null}
                    {isHovered ? (
                      <motion.span
                        layoutId="landing-nav-hover"
                        transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                        className="dt-nav-pill-hover absolute inset-0 rounded-full"
                      />
                    ) : null}
                    <span className="relative z-10">{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Upper Right Controls: Language, Theme, Log in, Sign up */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <div className="hidden items-center gap-1.5 sm:flex sm:gap-2">
                <LanguageSwitcher />
                <ThemeToggle />
              </div>

              {isAuthenticated ? (
                <Link
                  href="/dashboard"
                  className="dt-btn dt-btn-stroke group inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold whitespace-nowrap backdrop-blur-md sm:px-3.5"
                >
                  <span>{t('landing.openDashboard')}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="dt-btn dt-btn-surface hidden h-9 shrink-0 items-center rounded-xl px-3.5 text-xs font-medium whitespace-nowrap backdrop-blur-md sm:inline-flex"
                  >
                    {t('landing.login')}
                  </Link>
                  <Link
                    href="/register"
                    className="dt-btn dt-btn-stroke group inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap backdrop-blur-md"
                  >
                    <span>{t('landing.signUp')}</span>
                    <ArrowRight className="hidden h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1 sm:inline" />
                  </Link>
                </>
              )}

              {/* Mobile Morphing Menu Button */}
              <div className="relative md:hidden">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((v) => !v)}
                  aria-label={mobileMenuOpen ? t('chrome.landing.closeMenu') : t('chrome.landing.openMenu')}
                  aria-expanded={mobileMenuOpen}
                  className="dt-btn dt-btn-outline flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-border bg-elevated/60 text-foreground"
                >
                  <IconSwap iconKey={mobileMenuOpen ? 'close' : 'menu'}>
                    {mobileMenuOpen ? (
                      <X className="h-4 w-4 text-primary" />
                    ) : (
                      <Menu className="h-4 w-4" />
                    )}
                  </IconSwap>
                </button>

                <DropdownMorph
                  open={mobileMenuOpen}
                  className="absolute right-0 z-50 mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-border bg-card p-2.5 shadow-2xl"
                >
                  <div className="space-y-1">
                    {navItems.map((item) => {
                      const active = pathname === item.href;
                      return (
                        <Link
                          key={item.id}
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={cn(
                            'dt-nav-item block rounded-xl px-3.5 py-2 text-xs font-semibold transition-all',
                            active
                              ? 'dt-nav-pill-active text-[#A63206] dark:text-[#FF8D5A]'
                              : 'text-muted-foreground hover:bg-elevated/80 hover:text-foreground',
                          )}
                        >
                          {item.label}
                        </Link>
                      );
                    })}

                    <div className="my-2 flex items-center justify-between gap-2 border-y border-border/70 py-2.5 sm:hidden">
                      <LanguageSwitcher align="left" />
                      <ThemeToggle />
                    </div>

                    {!isAuthenticated ? (
                      <div className="grid grid-cols-2 gap-1.5 pt-1 sm:grid-cols-1">
                        <Link
                          href="/login"
                          onClick={() => setMobileMenuOpen(false)}
                          className="block rounded-xl border border-border bg-elevated/50 px-3 py-2 text-center text-xs font-semibold whitespace-nowrap text-foreground hover:border-primary/50"
                        >
                          {t('landing.login')}
                        </Link>
                        <Link
                          href="/register"
                          onClick={() => setMobileMenuOpen(false)}
                          className="block rounded-xl bg-primary px-3 py-2 text-center text-xs font-semibold whitespace-nowrap text-primary-foreground sm:hidden"
                        >
                          {t('landing.signUp')}
                        </Link>
                      </div>
                    ) : null}
                  </div>
                </DropdownMorph>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main>{children}</main>

      {/* Shared 4-Column Structured Footer + Developer Attribution */}
      <footer className="border-t border-border/70 bg-card/40 px-4 pt-12 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
            <div className="space-y-4 sm:col-span-2 lg:col-span-1">
              <Link href="/" className="inline-flex items-center gap-2.5">
                <div className="h-9 w-9 shrink-0">
                  <DevTrackLogo variant="badge" />
                </div>
                <span className="font-mono text-lg font-bold tracking-tight text-foreground">
                  Dev<span className="text-primary">Track</span>
                </span>
              </Link>
              <p className="font-mono text-[11px] tracking-[0.18em] text-muted-foreground uppercase">
                {t('landing.footerTagline')}
              </p>
              <div className="flex items-center gap-2.5 text-muted-foreground">
                <a
                  href="https://github.com/Ememman"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Ememman on GitHub"
                  className="dt-btn dt-btn-outline flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card hover:text-primary"
                >
                  <Github className="h-4 w-4" />
                </a>
                <a
                  href="https://www.linkedin.com/in/james-emmanuel-mendoza-46b377373"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="James Emmanuel Mendoza on LinkedIn"
                  className="dt-btn dt-btn-outline flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card hover:text-primary"
                >
                  <Linkedin className="h-4 w-4" />
                </a>
              </div>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <p className="font-semibold tracking-wider text-primary uppercase">
                {t('chrome.landing.footerExplore')}
              </p>
              <ul className="space-y-2 text-muted-foreground">
                <li>
                  <Link href="/" className="transition-colors hover:text-foreground">
                    {t('landing.navHome')}
                  </Link>
                </li>
                <li>
                  <Link href="/workflow" className="transition-colors hover:text-foreground">
                    {t('landing.navWorkflow')}
                  </Link>
                </li>
                <li>
                  <Link href="/features" className="transition-colors hover:text-foreground">
                    {t('landing.navFeatures')}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/privacy-architecture"
                    className="transition-colors hover:text-foreground"
                  >
                    {t('landing.navPrivacy')}
                  </Link>
                </li>
                <li>
                  <Link href="/ecosystem" className="transition-colors hover:text-foreground">
                    {t('landing.navEcosystem')}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <p className="font-semibold tracking-wider text-primary uppercase">
                {t('chrome.landing.footerPlatform')}
              </p>
              <ul className="space-y-2 text-muted-foreground">
                <li>
                  <Link href="/dashboard" className="transition-colors hover:text-foreground">
                    {t('nav.items.dashboard')}
                  </Link>
                </li>
                <li>
                  <Link href="/inbox" className="transition-colors hover:text-foreground">
                    {t('nav.items.inbox')}
                  </Link>
                </li>
                <li>
                  <Link href="/ci-metrics" className="transition-colors hover:text-foreground">
                    {t('nav.items.ciMetrics')}
                  </Link>
                </li>
                <li>
                  <Link href="/calendar" className="transition-colors hover:text-foreground">
                    {t('pages.calendar.title')}
                  </Link>
                </li>
                <li>
                  <Link href="/ai-summaries" className="transition-colors hover:text-foreground">
                    {t('pages.aiSummaries.title')}
                  </Link>
                </li>
                <li>
                  <Link href="/wrapped/weekly" className="transition-colors hover:text-foreground">
                    {t('chrome.landing.weeklyRecapWrapped')}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <p className="font-semibold tracking-wider text-primary uppercase">
                {t('chrome.landing.footerAccessLegal')}
              </p>
              <ul className="space-y-2 text-muted-foreground">
                <li>
                  <Link href="/login" className="transition-colors hover:text-foreground">
                    {t('landing.login')}
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="transition-colors hover:text-foreground">
                    {t('landing.signUp')}
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="transition-colors hover:text-foreground">
                    {t('pages.privacy.title')}
                  </Link>
                </li>
                <li>
                  <Link href="/privacy-policy" className="transition-colors hover:text-foreground">
                    {t('auth.privacyPolicy')}
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="transition-colors hover:text-foreground">
                    {t('auth.termsOfService')}
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-border/70 pt-6 font-mono text-[11px] text-muted-foreground sm:flex-row">
            <span>{t('chrome.landing.copyright')}</span>
          </div>
        </div>
      </footer>

      {showBackToTopFab ? (
        <GooeyPlusReveal
          className="right-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] md:right-5 md:bottom-6"
          actions={fabActions ?? defaultFabActions}
        />
      ) : null}
    </div>
  );
}

/**
 * Reusable Obsidian Ember bottom page-bridge banner for scrolling smoothly
 * from one dedicated landing page to the next.
 */
export function LandingNextPageBanner({
  eyebrow,
  title,
  description,
  nextHref,
  nextLabel,
  secondaryHref = '/register',
  secondaryLabel,
}: {
  eyebrow: string;
  title: string;
  description: string;
  nextHref: string;
  nextLabel: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}) {
  const { t } = useI18n();
  const resolvedSecondaryLabel = secondaryLabel ?? t('landing.getStarted');

  return (
    <ScrollStage>
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24">
        <div className="relative overflow-hidden rounded-3xl border border-primary/30 bg-linear-to-br from-card via-card to-primary/10 p-5 shadow-2xl sm:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 right-0 h-52 w-52 rounded-full bg-primary/20 blur-3xl"
          />
          <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="min-w-0 max-w-xl flex-1 space-y-2">
              <p className="inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.2em] text-primary uppercase">
                <Flame className="h-3.5 w-3.5" />
                {eyebrow}
              </p>
              <h2 className="font-mono text-xl font-bold tracking-tight text-foreground sm:text-3xl">
                {title}
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {description}
              </p>
            </div>
            <div className="flex w-full shrink-0 flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-nowrap sm:items-center sm:gap-3">
              <Link
                href={nextHref}
                className="dt-btn dt-btn-surface group inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl px-6 text-xs font-semibold whitespace-nowrap backdrop-blur-md sm:w-auto sm:text-sm"
              >
                <span>{nextLabel}</span>
                <ArrowRight className="h-4 w-4 text-primary transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
              <Link
                href={secondaryHref}
                className="dt-btn dt-btn-stroke group inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl px-6 text-xs font-semibold whitespace-nowrap backdrop-blur-md sm:w-auto sm:text-sm"
              >
                <span>{resolvedSecondaryLabel}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </ScrollStage>
  );
}
