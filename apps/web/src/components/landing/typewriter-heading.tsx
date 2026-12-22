'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface TypewriterHeadingProps {
  phrases: string[];
  className?: string;
}

/**
 * Cycles through 5 engineering phrases with smooth typing, pause, and
 * backspacing animations, plus a crisp blinking Obsidian Ember cursor.
 */
export function TypewriterHeading({
  phrases,
  className,
}: TypewriterHeadingProps) {
  const safePhrases = phrases.length > 0 ? phrases : ['Track your craft'];
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [charCount, setCharCount] = useState(safePhrases[0].length);
  const [phase, setPhase] = useState<'pausing' | 'deleting' | 'typing'>('pausing');

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setCharCount(safePhrases[0].length);
      return;
    }

    const current = safePhrases[phraseIdx % safePhrases.length];

    let delay = 75;
    if (phase === 'pausing') delay = 1900;
    else if (phase === 'deleting') delay = 42;
    else if (phase === 'typing') delay = 68;

    const timer = window.setTimeout(() => {
      if (phase === 'pausing') {
        setPhase('deleting');
      } else if (phase === 'deleting') {
        if (charCount > 0) {
          setCharCount((c) => c - 1);
        } else {
          setPhraseIdx((i) => (i + 1) % safePhrases.length);
          setPhase('typing');
        }
      } else {
        if (charCount < current.length) {
          setCharCount((c) => c + 1);
        } else {
          setPhase('pausing');
        }
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [charCount, phase, phraseIdx, safePhrases]);

  const activeText = safePhrases[phraseIdx % safePhrases.length].slice(0, charCount);

  return (
    <h2
      aria-label={safePhrases[phraseIdx % safePhrases.length]}
      className={cn(
        'inline-flex min-h-[1.3em] items-center justify-center font-mono text-3xl font-bold tracking-tight text-primary sm:text-4xl',
        className,
      )}
    >
      <span>{activeText}</span>
      <span
        aria-hidden="true"
        className="ml-1 inline-block h-[1em] w-[2.5px] animate-pulse rounded-full bg-primary/80"
      />
    </h2>
  );
}
