'use client';

import { Pause, Play, Stop } from '@gravity-ui/icons';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, Flame, PictureInPicture2 } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useFocusTimer } from '@/providers/focus-timer-provider';
import { useI18n } from '@/providers/i18n-provider';

export function FloatingFocusOverlay() {
  const pathname = usePathname();
  const { t } = useI18n();
  const {
    activeId,
    title,
    targetMinutes,
    elapsedSeconds,
    remainingSeconds,
    running,
    isEnding,
    isPipSupported,
    isPipOpen,
    toggleRunning,
    completeSession,
    openPipOverlay,
  } = useFocusTimer();

  const visible = Boolean(activeId) && pathname !== '/focus-sessions';

  const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, '0');
  const secs = String(remainingSeconds % 60).padStart(2, '0');
  const pct = Math.min(100, Math.round((elapsedSeconds / Math.max(1, targetMinutes * 60)) * 100));

  return (
    <AnimatePresence>
      {visible ? (
        <motion.aside
          role="region"
          aria-live="off"
          initial={{ opacity: 0, y: 24, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          aria-label={t('focusOverlay.regionAria')}
          className="fixed inset-x-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-[70] mx-auto max-w-xs overflow-hidden rounded-2xl border border-primary/40 bg-card/95 shadow-2xl backdrop-blur-md sm:inset-x-auto sm:right-5 sm:bottom-5 sm:mx-0 sm:w-full"
        >
          <div className="h-1 w-full bg-elevated">
            <div
              className="h-full bg-gradient-to-r from-primary to-[#FF9B6A] transition-[width] duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-3 p-3.5">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <Flame
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 shrink-0 text-primary ${running ? 'animate-pulse motion-reduce:animate-none' : 'opacity-50'}`}
                />
                <span className="truncate text-xs font-semibold text-foreground">
                  {title}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-2">
                <span className="font-mono text-xl font-bold tracking-tight text-foreground">
                  {mins}:{secs}
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  {running ? t('focusOverlay.inFlow') : t('focusOverlay.paused')}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <Button
                type="button"
                size="icon"
                variant="outline"
                className="h-8 w-8"
                onClick={toggleRunning}
                aria-label={running ? t('focusOverlay.pauseAria') : t('focusOverlay.resumeAria')}
                title={running ? t('focusOverlay.pause') : t('focusOverlay.resume')}
              >
                {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </Button>

              {isPipSupported ? (
                <Button
                  type="button"
                  size="icon"
                  variant={isPipOpen ? 'default' : 'outline'}
                  className="h-8 w-8"
                  onClick={() => void openPipOverlay()}
                  aria-label={t('focusOverlay.pipAria')}
                  title={t('focusOverlay.pipTitle')}
                >
                  <PictureInPicture2 className="h-3.5 w-3.5" />
                </Button>
              ) : null}

              <Button
                type="button"
                size="icon"
                className="h-8 w-8"
                disabled={isEnding}
                onClick={completeSession}
                aria-label={t('focusOverlay.completeAria')}
                title={t('focusOverlay.completeTitle')}
              >
                <Stop className="h-3.5 w-3.5" />
              </Button>

              <Link
                href="/focus-sessions"
                aria-label={t('focusOverlay.openSessionsAria')}
                title={t('focusOverlay.openSessionsAria')}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-elevated hover:text-foreground"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
