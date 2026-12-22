'use client';

import { ArrowLeft, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

export interface NavLinkItem {
  href: string;
  label: string;
}

interface BackButtonProps {
  href?: string;
  label?: string;
  useHistory?: boolean;
  className?: string;
}

/**
 * Consistent Obsidian Ember back navigation pill.
 * - If `useHistory` is true, attempts `router.back()` when same-origin history exists,
 *   falling back to `href` (default `/settings#privacy`).
 * - Otherwise renders a direct Next.js `<Link>` to `href`.
 */
export function BackButton({
  href = '/dashboard',
  label = 'Back',
  useHistory = false,
  className,
}: BackButtonProps) {
  const router = useRouter();

  const baseClass = cn(
    'group inline-flex items-center gap-1.5 rounded-lg border border-border bg-card/85 px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-all duration-150 hover:border-primary/50 hover:bg-primary/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
    className,
  );

  if (useHistory) {
    const handleBack = () => {
      if (typeof window !== 'undefined' && window.history.length > 1) {
        const ref = document.referrer;
        if (!ref || ref.startsWith(window.location.origin)) {
          router.back();
          return;
        }
      }
      router.push(href);
    };

    return (
      <button type="button" onClick={handleBack} className={cn(baseClass, 'cursor-pointer')}>
        <ArrowLeft className="h-3.5 w-3.5 text-primary transition-transform duration-150 group-hover:-translate-x-0.5" />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <Link href={href} className={baseClass}>
      <ArrowLeft className="h-3.5 w-3.5 text-primary transition-transform duration-150 group-hover:-translate-x-0.5" />
      <span>{label}</span>
    </Link>
  );
}

interface QuickNavPillProps {
  href: string;
  label: string;
  className?: string;
}

export function QuickNavPill({ href, label, className }: QuickNavPillProps) {
  return (
    <Link
      href={href}
      className={cn(
        'group inline-flex items-center gap-1 rounded-lg border border-border/80 bg-elevated/50 px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-all duration-150 hover:border-primary/45 hover:bg-primary/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
        className,
      )}
    >
      <span>{label}</span>
      <ArrowRight className="h-3 w-3 text-primary/80 transition-transform duration-150 group-hover:translate-x-0.5" />
    </Link>
  );
}

/**
 * Compact browser-history Back / Forward buttons for the global topbar.
 */
export function HistoryNavButtons({ className }: { className?: string }) {
  const router = useRouter();

  return (
    <div
      className={cn(
        'hidden items-center overflow-hidden rounded-lg border border-border bg-elevated/60 sm:inline-flex',
        className,
      )}
      role="group"
      aria-label="Page history navigation"
    >
      <button
        type="button"
        onClick={() => router.back()}
        title="Go back"
        aria-label="Go back"
        className="flex h-8 w-8 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:bg-primary/15 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
      </button>
      <span className="h-4 w-px bg-border" aria-hidden="true" />
      <button
        type="button"
        onClick={() => router.forward()}
        title="Go forward"
        aria-label="Go forward"
        className="flex h-8 w-8 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:bg-primary/15 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
      >
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
