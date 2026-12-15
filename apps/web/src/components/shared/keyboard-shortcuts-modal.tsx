'use client';

import { Keyboard, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const SHORTCUTS = [
  { keys: ['Ctrl / ⌘', 'K'], desc: 'Open Command Palette' },
  { keys: ['?'], desc: 'Show Keyboard Shortcuts' },
  { keys: ['g', 'd'], desc: 'Go to Dashboard' },
  { keys: ['g', 'a'], desc: 'Go to Activity Timeline' },
  { keys: ['g', 'p'], desc: 'Go to Productivity Analytics' },
  { keys: ['g', 'w'], desc: 'Go to Monthly Wrapped' },
  { keys: ['g', 's'], desc: 'Go to Settings' },
  { keys: ['f'], desc: 'Open Focus Sessions' },
];

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export function KeyboardShortcutsModal() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const chordPrefixRef = useRef<{ key: string; at: number } | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        setOpen(false);
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey || isTypingTarget(e.target)) {
        return;
      }

      if (e.key === '?') {
        e.preventDefault();
        setOpen((prev) => !prev);
        return;
      }

      const now = Date.now();
      const lower = e.key.toLowerCase();

      if (chordPrefixRef.current && now - chordPrefixRef.current.at < 900) {
        const prefix = chordPrefixRef.current.key;
        chordPrefixRef.current = null;
        if (prefix === 'g') {
          if (lower === 'd') router.push('/dashboard');
          else if (lower === 'a') router.push('/activity');
          else if (lower === 'p') router.push('/productivity');
          else if (lower === 'w') router.push('/wrapped/monthly');
          else if (lower === 's') router.push('/settings');
          return;
        }
      }

      if (lower === 'g') {
        chordPrefixRef.current = { key: 'g', at: now };
        return;
      }

      if (lower === 'f') {
        router.push('/focus-sessions');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, router]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-primary" />
            <h2 id="shortcuts-modal-title" className="text-sm font-semibold text-foreground">
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close shortcuts dialog"
            onClick={() => setOpen(false)}
            className="rounded-md p-1 text-muted-foreground hover:bg-elevated hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="divide-y divide-border text-xs">
          {SHORTCUTS.map((s) => (
            <div key={s.desc} className="flex items-center justify-between py-2.5">
              <span className="text-muted-foreground">{s.desc}</span>
              <div className="flex items-center gap-1">
                {s.keys.map((k) => (
                  <kbd
                    key={k}
                    className="rounded-md border border-border bg-elevated px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
