'use client';

import { ChevronLeft, ChevronRight } from '@gravity-ui/icons';
import { motion } from 'framer-motion';
import { AnimatedSelect } from '@/components/ui/animated-select';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';

interface PaginationBarProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (nextPage: number) => void;
  onLimitChange?: (nextLimit: number) => void;
}

export function PaginationBar({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
  onLimitChange,
}: PaginationBarProps) {
  const { t } = useI18n();
  if (total === 0) return null;

  const start = (page - 1) * limit + 1;
  const end = Math.min(total, page * limit);

  const pages: number[] = [];
  const half = 2;
  let from = Math.max(1, page - half);
  const to = Math.min(totalPages, from + 4);
  from = Math.max(1, to - 4);
  for (let p = from; p <= to; p++) pages.push(p);

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border/85 bg-card/90 px-4 py-3 shadow-xs sm:flex-row sm:items-center sm:justify-between">
      <p className="font-mono text-xs text-muted-foreground">
        {t('chrome.pagination.showing')}{' '}
        <strong className="text-foreground">{start}–{end}</strong>{' '}
        {t('chrome.pagination.of')}{' '}
        <strong className="text-foreground">{total}</strong>{' '}
        {t('chrome.pagination.records')}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        {onLimitChange ? (
          <AnimatedSelect
            size="sm"
            value={String(limit)}
            onChange={(val) => onLimitChange(Number(val))}
            options={Array.from(new Set([10, 12, 20, 50, limit]))
              .sort((a, b) => a - b)
              .map((n) => ({ value: String(n), label: t('chrome.pagination.perPage', { count: n }) }))}
            className="w-28"
            ariaLabel={t('chrome.pagination.perPageAria')}
          />
        ) : null}

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-lg"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label={t('chrome.pagination.previousPageAria')}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>

          {pages.map((p) => {
            const active = p === page;
            return (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                className={cn(
                  'relative flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg px-2 text-xs font-semibold transition-colors',
                  active
                    ? 'text-primary-foreground'
                    : 'border border-border bg-card text-muted-foreground hover:border-primary/40 hover:bg-elevated hover:text-foreground',
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="pagination-active-page"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    className="absolute inset-0 rounded-lg bg-primary shadow-sm shadow-primary/35"
                  />
                ) : null}
                <span className="relative z-10">{p}</span>
              </button>
            );
          })}

          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-lg"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            aria-label={t('chrome.pagination.nextPageAria')}
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
