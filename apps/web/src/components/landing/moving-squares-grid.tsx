'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

interface MovingSquaresGridProps {
  /** Square cell size in CSS pixels. */
  squareSize?: number;
  /** Diagonal drift speed in px per animation frame (upper-left -> bottom-right). */
  speed?: number;
  className?: string;
}

/**
 * Interactive diagonal-drifting square grid (`upper-left -> bottom-right`)
 * rendered on a crisp HiDPI `<canvas>`. Hovered squares highlight smoothly
 * with an Obsidian Ember glow and gentle trail decay.
 */
export function MovingSquaresGrid({
  squareSize = 46,
  speed = 0.28,
  className,
}: MovingSquaresGridProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const parent = canvas.parentElement;
    if (!parent) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let isVisible = true;

    // Continuous diagonal offset (upper-left -> bottom-right: x++, y++)
    let offsetX = 0;
    let offsetY = 0;

    // Pointer position in CSS px relative to canvas
    let pointerX = -9999;
    let pointerY = -9999;

    // Map of cell key (`col:row` in world grid coordinates) -> highlight alpha [0..1]
    const trails = new Map<string, number>();

    const resize = () => {
      const rect = parent.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
        pointerX = x;
        pointerY = y;
      } else {
        pointerX = -9999;
        pointerY = -9999;
      }
    };

    const onPointerLeave = () => {
      pointerX = -9999;
      pointerY = -9999;
    };

    resize();
    window.addEventListener('resize', resize);
    parent.addEventListener('pointermove', onPointerMove, { passive: true });
    parent.addEventListener('pointerleave', onPointerLeave);

    const draw = () => {
      if (!isVisible) {
        rafId = 0;
        return;
      }
      const isDark = document.documentElement.classList.contains('dark');
      ctx.clearRect(0, 0, width, height);

      if (!prefersReduced) {
        offsetX += speed;
        offsetY += speed;
      }

      // Compute visible world cell range
      const startCol = Math.floor(-offsetX / squareSize) - 1;
      const endCol = Math.ceil((width - offsetX) / squareSize) + 1;
      const startRow = Math.floor(-offsetY / squareSize) - 1;
      const endRow = Math.ceil((height - offsetY) / squareSize) + 1;

      // Determine currently hovered world cell
      if (pointerX >= 0 && pointerY >= 0) {
        const hoveredCol = Math.floor((pointerX - offsetX) / squareSize);
        const hoveredRow = Math.floor((pointerY - offsetY) / squareSize);
        trails.set(`${hoveredCol}:${hoveredRow}`, 1);
      }

      // Subtle grid stroke color matching Obsidian Ember dark / light surfaces
      const lineStroke = isDark
        ? 'rgba(148, 163, 184, 0.11)'
        : 'rgba(20, 23, 31, 0.065)';

      ctx.lineWidth = 1;
      ctx.strokeStyle = lineStroke;

      for (let col = startCol; col <= endCol; col++) {
        const x = col * squareSize + offsetX;
        for (let row = startRow; row <= endRow; row++) {
          const y = row * squareSize + offsetY;
          const key = `${col}:${row}`;
          const glow = trails.get(key);

          if (glow && glow > 0.01) {
            ctx.fillStyle = isDark
              ? `rgba(255, 113, 51, ${(0.24 * glow).toFixed(3)})`
              : `rgba(204, 65, 11, ${(0.16 * glow).toFixed(3)})`;
            ctx.fillRect(x + 0.5, y + 0.5, squareSize - 1, squareSize - 1);

            ctx.strokeStyle = isDark
              ? `rgba(255, 137, 87, ${(0.62 * glow).toFixed(3)})`
              : `rgba(204, 65, 11, ${(0.56 * glow).toFixed(3)})`;
            ctx.strokeRect(x + 0.5, y + 0.5, squareSize - 1, squareSize - 1);
            ctx.strokeStyle = lineStroke;
          } else {
            ctx.strokeRect(x + 0.5, y + 0.5, squareSize, squareSize);
          }
        }
      }

      // Decay hovered trails smoothly
      for (const [key, value] of trails.entries()) {
        const next = value - 0.025;
        if (next <= 0.01) {
          trails.delete(key);
        } else {
          trails.set(key, next);
        }
      }

      // Soft radial vignette using theme-matched transparent stops (avoids grey mud in light mode)
      const vignette = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * 0.2,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.74,
      );
      vignette.addColorStop(
        0,
        isDark ? 'rgba(13, 15, 19, 0)' : 'rgba(250, 249, 247, 0)',
      );
      vignette.addColorStop(
        1,
        isDark ? 'rgba(13, 15, 19, 0.92)' : 'rgba(250, 249, 247, 0.94)',
      );
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, width, height);

      rafId = window.requestAnimationFrame(draw);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = Boolean(entry?.isIntersecting);
        if (isVisible && rafId === 0) {
          rafId = window.requestAnimationFrame(draw);
        }
      },
      { threshold: 0 },
    );
    observer.observe(parent);

    rafId = window.requestAnimationFrame(draw);

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      parent.removeEventListener('pointermove', onPointerMove);
      parent.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [squareSize, speed]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 h-full w-full', className)}
    />
  );
}
