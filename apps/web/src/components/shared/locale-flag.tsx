'use client';

import type { Locale } from '@/i18n/config';
import { cn } from '@/lib/utils';

/**
 * Crisp inline SVG flags for all 8 DevTrack locales.
 * Uses inline SVG instead of Unicode flag emojis so Windows renders real flags
 * (not two-letter country codes like "US" / "PH").
 */
export function LocaleFlag({
  locale,
  className,
}: {
  locale: Locale;
  className?: string;
}) {
  const base = cn(
    'inline-block h-4 w-5 shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/15 dark:ring-white/15',
    className,
  );

  switch (locale) {
    case 'en':
      return (
        <svg viewBox="0 0 24 18" className={base} aria-hidden="true">
          <rect width="24" height="18" fill="#B22234" />
          <rect y="2.6" width="24" height="1.4" fill="#FFFFFF" />
          <rect y="5.4" width="24" height="1.4" fill="#FFFFFF" />
          <rect y="8.2" width="24" height="1.4" fill="#FFFFFF" />
          <rect y="11" width="24" height="1.4" fill="#FFFFFF" />
          <rect y="13.8" width="24" height="1.4" fill="#FFFFFF" />
          <rect width="10.5" height="9.6" fill="#3C3B6E" />
          <g fill="#FFFFFF">
            <circle cx="2.2" cy="2.2" r="0.65" />
            <circle cx="5.2" cy="2.2" r="0.65" />
            <circle cx="8.2" cy="2.2" r="0.65" />
            <circle cx="3.7" cy="4.7" r="0.65" />
            <circle cx="6.7" cy="4.7" r="0.65" />
            <circle cx="2.2" cy="7.2" r="0.65" />
            <circle cx="5.2" cy="7.2" r="0.65" />
            <circle cx="8.2" cy="7.2" r="0.65" />
          </g>
        </svg>
      );

    case 'fil':
      return (
        <svg viewBox="0 0 24 18" className={base} aria-hidden="true">
          <rect width="24" height="9" fill="#0038A8" />
          <rect y="9" width="24" height="9" fill="#CE1126" />
          <polygon points="0,0 11,9 0,18" fill="#FFFFFF" />
          <circle cx="3.9" cy="9" r="2.1" fill="#FCD116" />
          <circle cx="1.6" cy="3.1" r="0.7" fill="#FCD116" />
          <circle cx="1.6" cy="14.9" r="0.7" fill="#FCD116" />
          <circle cx="8.6" cy="9" r="0.7" fill="#FCD116" />
        </svg>
      );

    case 'zh-Hans':
      return (
        <svg viewBox="0 0 24 18" className={base} aria-hidden="true">
          <rect width="24" height="18" fill="#DE2910" />
          <polygon
            points="5,2.5 5.65,4.5 7.75,4.5 6.05,5.7 6.7,7.7 5,6.45 3.3,7.7 3.95,5.7 2.25,4.5 4.35,4.5"
            fill="#FFDE00"
          />
          <circle cx="9.6" cy="2.7" r="0.65" fill="#FFDE00" />
          <circle cx="11.1" cy="4.4" r="0.65" fill="#FFDE00" />
          <circle cx="11.1" cy="6.6" r="0.65" fill="#FFDE00" />
          <circle cx="9.6" cy="8.3" r="0.65" fill="#FFDE00" />
        </svg>
      );

    case 'ja':
      return (
        <svg viewBox="0 0 24 18" className={base} aria-hidden="true">
          <rect width="24" height="18" fill="#FFFFFF" />
          <circle cx="12" cy="9" r="4.6" fill="#BC002D" />
        </svg>
      );

    case 'ko':
      return (
        <svg viewBox="0 0 24 18" className={base} aria-hidden="true">
          <rect width="24" height="18" fill="#FFFFFF" />
          <path d="M12 4.6a4.4 4.4 0 0 1 0 8.8 2.2 2.2 0 0 1 0-4.4 2.2 2.2 0 0 0 0-4.4z" fill="#CD2E3A" />
          <path d="M12 13.4a4.4 4.4 0 0 1 0-8.8 2.2 2.2 0 0 1 0 4.4 2.2 2.2 0 0 0 0 4.4z" fill="#0047A0" />
          <g stroke="#111827" strokeWidth="1.1" strokeLinecap="round">
            <line x1="3.2" y1="5.2" x2="6" y2="2.6" />
            <line x1="4.4" y1="6.4" x2="7.2" y2="3.8" />
            <line x1="18" y1="2.6" x2="20.8" y2="5.2" />
            <line x1="16.8" y1="3.8" x2="19.6" y2="6.4" />
            <line x1="3.2" y1="12.8" x2="6" y2="15.4" />
            <line x1="4.4" y1="11.6" x2="7.2" y2="14.2" />
            <line x1="18" y1="15.4" x2="20.8" y2="12.8" />
            <line x1="16.8" y1="14.2" x2="19.6" y2="11.6" />
          </g>
        </svg>
      );

    case 'ms':
      return (
        <svg viewBox="0 0 24 18" className={base} aria-hidden="true">
          <rect width="24" height="18" fill="#CC0001" />
          <rect y="1.8" width="24" height="1.5" fill="#FFFFFF" />
          <rect y="4.8" width="24" height="1.5" fill="#FFFFFF" />
          <rect y="7.8" width="24" height="1.5" fill="#FFFFFF" />
          <rect y="10.8" width="24" height="1.5" fill="#FFFFFF" />
          <rect y="13.8" width="24" height="1.5" fill="#FFFFFF" />
          <rect y="16.6" width="24" height="1.4" fill="#FFFFFF" />
          <rect width="12.5" height="9.8" fill="#010066" />
          <circle cx="5.2" cy="4.9" r="3.1" fill="#FFCC00" />
          <circle cx="6.3" cy="4.9" r="2.5" fill="#010066" />
          <polygon
            points="8.9,2.7 9.4,4.2 10.9,4.2 9.7,5.1 10.2,6.6 8.9,5.7 7.6,6.6 8.1,5.1 6.9,4.2 8.4,4.2"
            fill="#FFCC00"
          />
        </svg>
      );

    case 'th':
      return (
        <svg viewBox="0 0 24 18" className={base} aria-hidden="true">
          <rect width="24" height="18" fill="#A51931" />
          <rect y="3" width="24" height="12" fill="#F4F5F8" />
          <rect y="6" width="24" height="6" fill="#2D2A4A" />
        </svg>
      );

    case 'id':
      return (
        <svg viewBox="0 0 24 18" className={base} aria-hidden="true">
          <rect width="24" height="9" fill="#CE1126" />
          <rect y="9" width="24" height="9" fill="#FFFFFF" />
        </svg>
      );
  }
}
