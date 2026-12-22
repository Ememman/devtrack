'use client';

import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

export interface BackLinkConfig {
  href: string;
  label: string;
  useHistory?: boolean;
}

interface BackButtonProps {
  href?: string;
  label?: string;
  useHistory?: boolean;
  className?: string;
}

/**
 * Minimal icon-only Obsidian Ember back button (`←`).
 * Uses `aria-label` and `title` for accessibility without adding text clutter.
 */
export function BackButton({
  href = '/settings#privacy',
  label = 'Go back',
  useHistory = false,
  className,
}: BackButtonProps) {
  const router = useRouter();

  const baseClass = cn(
    'group inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card/85 text-muted-foreground transition-all duration-150 hover:border-primary/50 hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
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
      <button
        type="button"
        onClick={handleBack}
        aria-label={label}
        title={label}
        className={cn(baseClass, 'cursor-pointer')}
      >
        <ArrowLeft className="h-4 w-4 transition-transform duration-150 group-hover:-translate-x-0.5" />
      </button>
    );
  }

  return (
    <Link href={href} aria-label={label} title={label} className={baseClass}>
      <ArrowLeft className="h-4 w-4 transition-transform duration-150 group-hover:-translate-x-0.5" />
    </Link>
  );
}
