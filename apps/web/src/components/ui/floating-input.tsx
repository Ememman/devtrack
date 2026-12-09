'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff } from 'lucide-react';
import * as React from 'react';
import { cn } from '@/lib/utils';

export interface FloatingInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'placeholder'> {
  label: string;
  error?: string;
  hint?: string;
  requiredMark?: boolean;
  leftIcon?: React.ReactNode;
  notchBgClassName?: string;
}

export const FloatingInput = React.forwardRef<HTMLInputElement, FloatingInputProps>(
  (
    {
      id,
      type = 'text',
      label,
      error,
      hint,
      requiredMark = false,
      leftIcon,
      notchBgClassName = 'bg-card',
      className,
      disabled,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;
    const isPassword = type === 'password';
    const [showPassword, setShowPassword] = React.useState(false);

    const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;

    return (
      <div className="w-full space-y-1.5">
        <div className="group relative">
          {leftIcon ? (
            <div
              className={cn(
                'pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-muted-foreground transition-colors duration-200',
                'group-focus-within:text-primary',
                error && 'text-[color:var(--danger)] group-focus-within:text-[color:var(--danger)]',
              )}
            >
              {leftIcon}
            </div>
          ) : null}

          <input
            ref={ref}
            id={inputId}
            type={resolvedType}
            placeholder=" "
            disabled={disabled}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
            className={cn(
              'peer h-12 w-full rounded-xl border bg-transparent text-sm text-foreground outline-none transition-all duration-200',
              leftIcon ? 'pl-10' : 'pl-3.5',
              isPassword ? 'pr-11' : 'pr-3.5',
              'border-border hover:border-foreground/30',
              'focus:border-primary focus:ring-2 focus:ring-primary/20',
              error &&
                'border-[color:var(--danger)] hover:border-[color:var(--danger)] focus:border-[color:var(--danger)] focus:ring-[color:var(--danger)]/20',
              'disabled:cursor-not-allowed disabled:opacity-50',
              className,
            )}
            {...props}
          />

          <label
            htmlFor={inputId}
            className={cn(
              'pointer-events-none absolute top-1/2 z-10 origin-left -translate-y-1/2 select-none px-1.5 text-sm text-muted-foreground transition-all duration-200 ease-out',
              leftIcon ? 'left-9' : 'left-2.5',
              notchBgClassName,
              // Float onto the top border when focused, has value, or browser-autofilled
              'peer-focus:top-0 peer-focus:left-3 peer-focus:-translate-y-1/2 peer-focus:text-[11px] peer-focus:font-semibold peer-focus:text-primary',
              'peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:left-3 peer-[:not(:placeholder-shown)]:-translate-y-1/2 peer-[:not(:placeholder-shown)]:text-[11px] peer-[:not(:placeholder-shown)]:font-medium',
              'peer-autofill:top-0 peer-autofill:left-3 peer-autofill:-translate-y-1/2 peer-autofill:text-[11px] peer-autofill:font-medium',
              error &&
                'text-[color:var(--danger)] peer-focus:text-[color:var(--danger)] peer-[:not(:placeholder-shown)]:text-[color:var(--danger)]',
            )}
          >
            {label}
            {requiredMark ? (
              <span className="ml-0.5 text-primary" aria-hidden="true">
                *
              </span>
            ) : null}
          </label>

          {isPassword ? (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              disabled={disabled}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              title={showPassword ? 'Hide password' : 'Show password'}
              className={cn(
                'absolute right-2.5 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150',
                'hover:bg-muted/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
                'disabled:pointer-events-none disabled:opacity-40',
              )}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={showPassword ? 'hide' : 'show'}
                  initial={{ opacity: 0, scale: 0.75, rotate: -10 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 0.75, rotate: 10 }}
                  transition={{ duration: 0.14, ease: 'easeOut' }}
                  className="flex items-center justify-center"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </motion.span>
              </AnimatePresence>
            </button>
          ) : null}
        </div>

        <AnimatePresence mode="wait">
          {error ? (
            <motion.p
              key="error"
              id={`${inputId}-error`}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="pl-1 text-xs font-medium text-[color:var(--danger)]"
            >
              {error}
            </motion.p>
          ) : hint ? (
            <p
              id={`${inputId}-hint`}
              className="pl-1 text-[11px] text-muted-foreground"
            >
              {hint}
            </p>
          ) : null}
        </AnimatePresence>
      </div>
    );
  },
);
FloatingInput.displayName = 'FloatingInput';
