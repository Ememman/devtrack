'use client';

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowRight, Heart, Plus, X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/utils';

export function Tilt3DCard({
  children,
  className,
  maxTilt = 6,
}: {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);

  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [maxTilt, -maxTilt]), {
    stiffness: 320,
    damping: 26,
  });
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-maxTilt, maxTilt]), {
    stiffness: 320,
    damping: 26,
  });

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <div style={{ perspective: 900 }} className="h-full">
      <motion.div
        ref={ref}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className={cn('h-full will-change-transform', className)}
      >
        {children}
      </motion.div>
    </div>
  );
}

export function NumberPopIn({
  value,
  className,
}: {
  value: string | number;
  className?: string;
}) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={String(value)}
        initial={{ opacity: 0, y: 10, scale: 0.88, filter: 'blur(4px)' }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
        exit={{ opacity: 0, y: -10, scale: 0.9, filter: 'blur(4px)' }}
        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
        className={cn('inline-block tabular-nums', className)}
      >
        {value}
      </motion.span>
    </AnimatePresence>
  );
}

export function TextStateSwap({
  stateKey,
  children,
  className,
}: {
  stateKey: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={cn('relative inline-flex overflow-hidden align-middle', className)}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={stateKey}
          initial={{ opacity: 0, y: 8, filter: 'blur(3px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -8, filter: 'blur(3px)' }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="inline-flex items-center gap-1.5"
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

const CONFETTI_COLORS = ['#FF7133', '#35C98A', '#60A5FA', '#F5B942', '#A78BFA', '#F06464'];

export function ConfettiBurst({ trigger }: { trigger: number }) {
  const [particles, setParticles] = useState<
    Array<{ id: number; x: number; y: number; rot: number; color: string; size: number }>
  >([]);

  useEffect(() => {
    if (trigger <= 0) return;
    const next = Array.from({ length: 18 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.35;
      const dist = 54 + Math.random() * 58;
      return {
        id: trigger * 100 + i,
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist - 18,
        rot: Math.random() * 360,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        size: 5 + (i % 4),
      };
    });
    setParticles(next);
    const t = setTimeout(() => setParticles([]), 900);
    return () => clearTimeout(t);
  }, [trigger]);

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
    >
      <AnimatePresence>
        {particles.map((p) => (
          <motion.span
            key={p.id}
            initial={{ opacity: 1, x: 0, y: 0, scale: 0.4, rotate: 0 }}
            animate={{ opacity: 0, x: p.x, y: p.y, scale: 1, rotate: p.rot }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.78, ease: [0.16, 1, 0.3, 1] }}
            style={{
              width: p.size,
              height: p.size * 1.4,
              backgroundColor: p.color,
            }}
            className="absolute rounded-[2px]"
          />
        ))}
      </AnimatePresence>
    </span>
  );
}

export interface GooeyAction {
  id: string;
  label: string;
  icon: ReactNode;
  onClick: () => void;
}

export function GooeyPlusReveal({
  actions,
  className,
}: {
  actions: GooeyAction[];
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const filterId = useId().replace(/:/g, '');

  return (
    <div className={cn('fixed right-5 bottom-20 z-40 md:bottom-6', className)}>
      <svg className="hidden" aria-hidden="true">
        <defs>
          <filter id={`gooey-${filterId}`}>
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      <div className="relative flex flex-col items-end gap-2.5">
        <AnimatePresence>
          {open &&
            actions.map((action, idx) => (
              <motion.button
                key={action.id}
                type="button"
                initial={{ opacity: 0, y: 18, scale: 0.55 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 14, scale: 0.55 }}
                transition={{
                  type: 'spring',
                  stiffness: 420,
                  damping: 26,
                  delay: (actions.length - 1 - idx) * 0.035,
                }}
                onClick={() => {
                  setOpen(false);
                  action.onClick();
                }}
                className="flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground shadow-lg transition-colors hover:border-primary/50 hover:bg-elevated"
              >
                <span className="text-primary">{action.icon}</span>
                <span>{action.label}</span>
              </motion.button>
            ))}
        </AnimatePresence>

        <motion.button
          type="button"
          aria-label={open ? 'Close quick actions' : 'Open quick actions'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          whileTap={{ scale: 0.92 }}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/35 transition-shadow hover:shadow-xl hover:shadow-primary/45"
        >
          <motion.span
            animate={{ rotate: open ? 45 : 0 }}
            transition={{ type: 'spring', stiffness: 450, damping: 24 }}
          >
            <Plus className="h-5 w-5" />
          </motion.span>
        </motion.button>
      </div>
    </div>
  );
}

export function IconSwap({
  iconKey,
  children,
  className,
}: {
  iconKey: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={cn('relative inline-flex items-center justify-center', className)}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={iconKey}
          initial={{ opacity: 0, scale: 0.5, rotate: -45 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          exit={{ opacity: 0, scale: 0.5, rotate: 45 }}
          transition={{ type: 'spring', stiffness: 480, damping: 26 }}
          className="inline-flex"
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function SuccessCheck({
  size = 18,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0 text-[color:var(--success)]', className)}
    >
      <motion.circle
        cx="12"
        cy="12"
        r="9.5"
        stroke="currentColor"
        strokeWidth="2"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.36, ease: 'easeOut' }}
      />
      <motion.path
        d="M8 12.4L10.9 15.2L16.2 9.4"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.28, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

export function AvatarGroupHover({
  items,
  className,
}: {
  items: Array<{ id: string; name: string; src: string }>;
  className?: string;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={cn('inline-flex items-center', className)}
    >
      {items.map((item, idx) => (
        <motion.div
          key={item.id}
          animate={{
            marginLeft: idx === 0 ? 0 : hovered ? 4 : -10,
            y: hovered ? -2 : 0,
          }}
          whileHover={{ scale: 1.15, y: -5, zIndex: 20 }}
          transition={{ type: 'spring', stiffness: 380, damping: 26 }}
          title={item.name}
          className="relative h-8 w-8 overflow-hidden rounded-full border-2 border-card bg-elevated shadow-sm"
        >
          <img src={item.src} alt={item.name} className="h-full w-full object-cover" />
        </motion.div>
      ))}
    </div>
  );
}

export function CardStackHover({
  cards,
  className,
  activeIndex,
  onSelect,
}: {
  cards: Array<{ id: string; content: ReactNode }>;
  className?: string;
  activeIndex?: number;
  onSelect?: (nextIndex: number) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [internalIdx, setInternalIdx] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const visible = cards.slice(0, 3);
  const currentIdx =
    activeIndex !== undefined ? activeIndex % visible.length : internalIdx % visible.length;
  const prevIdxRef = useRef(currentIdx);

  useEffect(() => {
    if (prevIdxRef.current !== currentIdx) {
      const forward =
        currentIdx > prevIdxRef.current ||
        (prevIdxRef.current === visible.length - 1 && currentIdx === 0);
      setDirection(forward ? 1 : -1);
      prevIdxRef.current = currentIdx;
    }
  }, [currentIdx, visible.length]);

  const handleCycle = () => {
    const next = (currentIdx + 1) % visible.length;
    setDirection(1);
    if (onSelect) {
      onSelect(next);
    } else {
      setInternalIdx(next);
    }
  };

  const activeCard = visible[currentIdx];
  const nextCard = visible[(currentIdx + 1) % visible.length];

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={handleCycle}
      role="button"
      tabIndex={0}
      aria-label="Turn notebook page to next architecture layer"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleCycle();
        }
      }}
      data-no-btn-hover
      style={{ perspective: 1400 }}
      className={cn(
        'relative h-32 w-full cursor-pointer select-none focus-visible:outline-none',
        className,
      )}
    >
      {/* Underlying stacked notebook sheets (depth edges on bottom-right) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 translate-x-2 translate-y-2 rounded-2xl border border-border/50 bg-card/45 shadow-sm"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 translate-x-1 translate-y-1 rounded-2xl border border-border/75 bg-card/75 p-4 opacity-80 shadow-md"
      >
        <div className="h-full opacity-35">{nextCard?.content}</div>
      </div>

      {/* Active turning notebook page hinged along the left spine */}
      <AnimatePresence mode="popLayout" initial={false} custom={direction}>
        {activeCard ? (
          <motion.div
            key={activeCard.id}
            custom={direction}
            variants={{
              enter: (dir: 1 | -1) =>
                dir > 0
                  ? { rotateY: 14, opacity: 0.72, scale: 0.985 }
                  : { rotateY: -108, opacity: 0.35, scale: 0.98 },
              center: {
                rotateY: hovered ? -7 : 0,
                opacity: 1,
                scale: 1,
              },
              exit: (dir: 1 | -1) =>
                dir > 0
                  ? {
                      rotateY: -115,
                      opacity: 0,
                      scale: 0.98,
                      transition: { duration: 0.5, ease: [0.4, 0, 0.2, 1] },
                    }
                  : {
                      rotateY: 18,
                      opacity: 0,
                      scale: 0.97,
                      transition: { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
                    },
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 230, damping: 24, mass: 0.85 }}
            style={{
              transformOrigin: 'left center',
              transformStyle: 'preserve-3d',
              backfaceVisibility: 'hidden',
              zIndex: 20,
            }}
            className="absolute inset-0 overflow-hidden rounded-2xl border border-primary/45 bg-card/95 p-4 shadow-[0_18px_42px_-16px_rgba(255,113,51,0.34),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-xl"
          >
            {/* Left notebook binding spine accent + subtle fold shadow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-primary/25 via-primary/5 to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-3 left-1.5 flex flex-col justify-between opacity-55"
            >
              <span className="h-1 w-1 rounded-full bg-primary/70" />
              <span className="h-1 w-1 rounded-full bg-primary/70" />
              <span className="h-1 w-1 rounded-full bg-primary/70" />
            </div>

            {/* Subtle right-edge page-curl sheen on hover */}
            <div
              aria-hidden="true"
              className={cn(
                'pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-white/[0.08] to-transparent transition-opacity duration-300',
                hovered ? 'opacity-100' : 'opacity-0',
              )}
            />

            <div className="relative z-10 h-full pl-2">{activeCard.content}</div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function ErrorShake({
  shakeKey,
  children,
  className,
}: {
  shakeKey: number | string | null | undefined;
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      key={shakeKey ? String(shakeKey) : 'idle'}
      animate={shakeKey ? { x: [0, -8, 8, -6, 6, -3, 3, 0] } : { x: 0 }}
      transition={{ duration: 0.42, ease: 'easeInOut' }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function DissolveClearInput({
  value,
  onChange,
  placeholder,
  leadingIcon,
  className,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  leadingIcon?: ReactNode;
  className?: string;
}) {
  const [dissolving, setDissolving] = useState(false);

  const handleClear = useCallback(() => {
    setDissolving(true);
    setTimeout(() => {
      onChange('');
      setDissolving(false);
    }, 150);
  }, [onChange]);

  return (
    <div className={cn('relative flex items-center', className)}>
      {leadingIcon && (
        <span className="pointer-events-none absolute left-3 text-muted-foreground">
          {leadingIcon}
        </span>
      )}
      <motion.input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        animate={
          dissolving
            ? { opacity: 0.25, filter: 'blur(4px)', scale: 0.99 }
            : { opacity: 1, filter: 'blur(0px)', scale: 1 }
        }
        transition={{ duration: 0.14 }}
        className={cn(
          'flex h-10 w-full rounded-lg border border-border bg-surface py-2 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
          leadingIcon ? 'pl-9' : 'pl-3',
        )}
      />
      <AnimatePresence>
        {value.length > 0 && (
          <motion.button
            type="button"
            aria-label="Clear input"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.6 }}
            transition={{ type: 'spring', stiffness: 480, damping: 28 }}
            onClick={handleClear}
            className="absolute right-2 rounded-md p-1 text-muted-foreground hover:bg-elevated hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

export function OrganicShimmer({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('craft-organic-shimmer rounded-xl', className)}
    />
  );
}

export function SkeletonReveal({
  loading,
  skeleton,
  children,
}: {
  loading: boolean;
  skeleton: ReactNode;
  children: ReactNode;
}) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      {loading ? (
        <motion.div
          key="skeleton"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          {skeleton}
        </motion.div>
      ) : (
        <motion.div
          key="content"
          initial={{ opacity: 0, y: 6, filter: 'blur(3px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function TextReveal({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ShimmerText({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <span className={cn('craft-shimmer-text', className)}>{children}</span>;
}

export function DropdownMorph({
  open,
  children,
  className,
}: {
  open: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: -6, filter: 'blur(4px)' }}
          animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, scale: 0.94, y: -4, filter: 'blur(3px)' }}
          transition={{ type: 'spring', stiffness: 460, damping: 30 }}
          style={{ transformOrigin: 'top right' }}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function CraftLikeButton({
  liked,
  count,
  onToggle,
  label = 'Like',
}: {
  liked: boolean;
  count?: number;
  onToggle: () => void;
  label?: string;
}) {
  return (
    <motion.button
      type="button"
      aria-pressed={liked}
      aria-label={label}
      whileTap={{ scale: 0.86 }}
      onClick={onToggle}
      className={cn(
        'relative inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
        liked
          ? 'border-[color:var(--danger)]/40 bg-[color:var(--danger)]/12 text-[color:var(--danger)]'
          : 'border-border bg-surface text-muted-foreground hover:text-foreground',
      )}
    >
      <motion.span
        animate={liked ? { scale: [1, 1.38, 0.92, 1] } : { scale: 1 }}
        transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
      >
        <Heart className={cn('h-3.5 w-3.5', liked && 'fill-current')} />
      </motion.span>
      {count !== undefined && <NumberPopIn value={count} />}
    </motion.button>
  );
}

export function LearnMoreHover({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'group/lm relative inline-flex items-center gap-1.5 text-xs font-medium text-primary transition-opacity hover:opacity-95',
        className,
      )}
    >
      <span className="relative after:absolute after:-bottom-0.5 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-current after:opacity-70 after:transition-transform after:duration-200 group-hover/lm:after:scale-x-100">
        {children}
      </span>
      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/lm:translate-x-1" />
    </span>
  );
}

export function CraftCheckbox({
  checked,
  onChange,
  label,
  ariaLabel,
  className,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <label
      className={cn(
        'inline-flex cursor-pointer select-none items-center gap-2.5 text-xs text-foreground',
        className,
      )}
    >
      <motion.button
        type="button"
        role="checkbox"
        aria-checked={checked}
        aria-label={ariaLabel ?? label ?? 'Toggle checkbox'}
        whileTap={{ scale: 0.88 }}
        onClick={() => onChange(!checked)}
        className={cn(
          'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
          checked
            ? 'border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/30'
            : 'border-border bg-surface hover:border-primary/50',
        )}
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <AnimatePresence initial={false}>
            {checked && (
              <motion.path
                d="M2.2 6.3L4.8 8.9L9.8 3.2"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                exit={{ pathLength: 0, opacity: 0 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              />
            )}
          </AnimatePresence>
        </svg>
      </motion.button>
      {label && <span>{label}</span>}
    </label>
  );
}
