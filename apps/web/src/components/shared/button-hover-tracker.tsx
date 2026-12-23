'use client';

import { useEffect } from 'react';

const HOVER_TARGET_SELECTOR = 'button:not(:disabled), .dt-btn, [role="button"]';

/**
 * Lightweight, zero-rerender pointer tracker that sets `--btn-x` and `--btn-y`
 * CSS custom properties on hovered buttons so Obsidian Ember radial spotlights
 * follow the cursor smoothly at 60-120fps. Automatically disabled on touch-only
 * devices or when `prefers-reduced-motion: reduce` is active.
 */
export function ButtonHoverTracker() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!window.matchMedia('(hover: hover)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let rafId = 0;
    let pendingTarget: HTMLElement | null = null;
    let pendingClientX = 0;
    let pendingClientY = 0;

    const flush = () => {
      rafId = 0;
      if (!pendingTarget) return;
      const rect = pendingTarget.getBoundingClientRect();
      pendingTarget.style.setProperty('--btn-x', `${Math.round(pendingClientX - rect.left)}px`);
      pendingTarget.style.setProperty('--btn-y', `${Math.round(pendingClientY - rect.top)}px`);
      pendingTarget = null;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const node = event.target;
      if (!(node instanceof Element)) return;
      const el = node.closest<HTMLElement>(HOVER_TARGET_SELECTOR);
      if (!el || el.hasAttribute('data-no-btn-hover')) return;

      pendingTarget = el;
      pendingClientX = event.clientX;
      pendingClientY = event.clientY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(flush);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return null;
}
