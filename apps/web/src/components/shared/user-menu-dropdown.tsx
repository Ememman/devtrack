'use client';

import {
  ArrowRightFromSquare,
  ChevronDown,
  Gear,
  Person,
} from '@gravity-ui/icons';
import { Flame } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { resolveUserAvatar } from '@/lib/avatar';
import { cn } from '@/lib/utils';
import { useI18n } from '@/providers/i18n-provider';

export function UserMenuDropdown() {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  if (!user) return null;

  const avatarSrc = resolveUserAvatar(user.avatarUrl, user.username);

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    router.replace('/login');
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className={cn(
          'dt-btn dt-btn-outline flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-elevated/60 px-2 hover:bg-elevated sm:gap-2 sm:px-2.5',
          open && 'border-primary/70 ring-2 ring-primary/15',
        )}
      >
        <div className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full border border-primary/40 bg-primary/15 text-primary">
          <img
            src={avatarSrc}
            alt={user.name}
            className="h-full w-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
          <Person className="h-3.5 w-3.5" />
        </div>
        <div className="hidden text-left sm:block">
          <p className="text-xs font-medium leading-none text-foreground">
            {user.name}
          </p>
          <p className="mt-0.5 text-[10px] leading-none text-muted-foreground">
            @{user.username}
          </p>
        </div>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.16 }}
          className="text-muted-foreground"
        >
          <ChevronDown className="h-3 w-3" />
        </motion.span>
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="absolute right-0 z-50 mt-2 w-56 max-w-[calc(100vw-1.5rem)] rounded-xl border border-border bg-card p-1.5 shadow-xl"
          >
            <div className="border-b border-border px-2.5 py-2">
              <p className="truncate text-xs font-semibold text-foreground">
                {user.name}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {user.email}
              </p>
            </div>

            <div className="py-1">
              <Link
                href="/wrapped/monthly"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-elevated"
              >
                <Flame className="h-3.5 w-3.5 text-primary" />
                {t('header.monthlyWrapped')}
              </Link>
              <Link
                href="/settings"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-elevated"
              >
                <Gear className="h-3.5 w-3.5 text-muted-foreground" />
                {t('header.settingsIntegrations')}
              </Link>
            </div>

            <div className="border-t border-border pt-1">
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[color:var(--danger)] transition-colors hover:bg-[color:var(--danger)]/10"
              >
                <ArrowRightFromSquare className="h-3.5 w-3.5" />
                {t('header.signOut')}
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
