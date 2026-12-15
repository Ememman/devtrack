'use client';

import { motion } from 'framer-motion';

export function WrappedIllustration3D({
  variant,
  className = 'h-24 w-24 sm:h-28 sm:w-28',
}: {
  variant: 'hero' | 'github' | 'productivity' | 'stack' | 'timeline' | 'persona';
  className?: string;
}) {
  return (
    <motion.div
      animate={{ y: [0, -6, 0], rotate: [0, 1.4, -1.2, 0] }}
      transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
      className={className}
      aria-hidden="true"
    >
      {variant === 'hero' && (
        <svg viewBox="0 0 120 120" fill="none" className="h-full w-full drop-shadow-2xl">
          <defs>
            <linearGradient id="ember-top" x1="20" y1="16" x2="100" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FED7AA" />
              <stop offset="45%" stopColor="#FF7133" />
              <stop offset="100%" stopColor="#EA580C" />
            </linearGradient>
            <linearGradient id="ember-left" x1="18" y1="45" x2="60" y2="102" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF8957" />
              <stop offset="100%" stopColor="#9A3412" />
            </linearGradient>
            <linearGradient id="ember-right" x1="60" y1="62" x2="102" y2="96" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#7C2D12" />
              <stop offset="100%" stopColor="#271411" />
            </linearGradient>
          </defs>
          <ellipse cx="60" cy="104" rx="34" ry="8" fill="#000" fillOpacity="0.35" />
          <path d="M60 16 L102 38 L60 60 L18 38 Z" fill="url(#ember-top)" />
          <path d="M18 38 L60 60 L60 100 L18 78 Z" fill="url(#ember-left)" />
          <path d="M60 60 L102 38 L102 78 L60 100 Z" fill="url(#ember-right)" />
          <path d="M22 38 L60 18.5 L98 38" stroke="#FFF" strokeOpacity="0.7" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="60" cy="38" r="7" fill="#FFF" fillOpacity="0.9" />
          <circle cx="60" cy="38" r="13" stroke="#FED7AA" strokeOpacity="0.45" strokeWidth="1.5" />
        </svg>
      )}

      {variant === 'github' && (
        <svg viewBox="0 0 120 120" fill="none" className="h-full w-full drop-shadow-2xl">
          <defs>
            <linearGradient id="gh-orb" x1="20" y1="20" x2="96" y2="96" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#BAE6FD" />
              <stop offset="50%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
            <linearGradient id="gh-branch" x1="32" y1="28" x2="88" y2="88" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E0F2FE" />
              <stop offset="100%" stopColor="#60A5FA" />
            </linearGradient>
          </defs>
          <rect x="16" y="16" width="88" height="88" rx="24" fill="#0F172A" fillOpacity="0.65" stroke="#60A5FA" strokeOpacity="0.35" strokeWidth="1.5" />
          <path d="M40 34 V86" stroke="url(#gh-branch)" strokeWidth="5" strokeLinecap="round" />
          <path d="M40 72 C40 56 80 60 80 42" stroke="url(#gh-branch)" strokeWidth="5" strokeLinecap="round" />
          <circle cx="40" cy="34" r="10" fill="url(#gh-orb)" stroke="#FFF" strokeWidth="2" />
          <circle cx="80" cy="42" r="10" fill="url(#gh-orb)" stroke="#FFF" strokeWidth="2" />
          <circle cx="40" cy="84" r="10" fill="url(#gh-orb)" stroke="#FFF" strokeWidth="2" />
        </svg>
      )}

      {variant === 'productivity' && (
        <svg viewBox="0 0 120 120" fill="none" className="h-full w-full drop-shadow-2xl">
          <defs>
            <linearGradient id="prod-ring" x1="20" y1="20" x2="100" y2="100" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#A7F3D0" />
              <stop offset="55%" stopColor="#35C98A" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="44" fill="#064E3B" fillOpacity="0.45" stroke="url(#prod-ring)" strokeWidth="6" />
          <circle cx="60" cy="60" r="32" stroke="#A7F3D0" strokeOpacity="0.3" strokeWidth="1.5" strokeDasharray="4 4" />
          <path d="M60 34 V60 L78 70" stroke="#ECFDF5" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="60" cy="60" r="6" fill="#35C98A" stroke="#FFF" strokeWidth="2" />
        </svg>
      )}

      {variant === 'stack' && (
        <svg viewBox="0 0 120 120" fill="none" className="h-full w-full drop-shadow-2xl">
          <defs>
            <linearGradient id="stack-1" x1="20" y1="22" x2="100" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#DDD6FE" />
              <stop offset="60%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#4C1D95" />
            </linearGradient>
            <linearGradient id="stack-2" x1="20" y1="46" x2="100" y2="78" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="60%" stopColor="#FF7133" />
              <stop offset="100%" stopColor="#9A3412" />
            </linearGradient>
            <linearGradient id="stack-3" x1="20" y1="70" x2="100" y2="102" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#BAE6FD" />
              <stop offset="60%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>
          </defs>
          <path d="M60 64 L102 82 L60 100 L18 82 Z" fill="url(#stack-3)" />
          <path d="M60 44 L102 62 L60 80 L18 62 Z" fill="url(#stack-2)" />
          <path d="M60 24 L102 42 L60 60 L18 42 Z" fill="url(#stack-1)" />
          <path d="M24 42 L60 26.5 L96 42" stroke="#FFF" strokeOpacity="0.7" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )}

      {variant === 'timeline' && (
        <svg viewBox="0 0 120 120" fill="none" className="h-full w-full drop-shadow-2xl">
          <defs>
            <linearGradient id="tl-line" x1="24" y1="20" x2="96" y2="100" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF8957" />
              <stop offset="50%" stopColor="#F5B942" />
              <stop offset="100%" stopColor="#35C98A" />
            </linearGradient>
          </defs>
          <rect x="16" y="16" width="88" height="88" rx="24" fill="#111827" fillOpacity="0.65" stroke="#FF8957" strokeOpacity="0.35" strokeWidth="1.5" />
          <path d="M36 86 C36 62 84 62 84 34" stroke="url(#tl-line)" strokeWidth="5" strokeLinecap="round" />
          <circle cx="36" cy="86" r="8" fill="#FF7133" stroke="#FFF" strokeWidth="2" />
          <circle cx="60" cy="60" r="8" fill="#F5B942" stroke="#FFF" strokeWidth="2" />
          <circle cx="84" cy="34" r="9" fill="#35C98A" stroke="#FFF" strokeWidth="2" />
        </svg>
      )}

      {variant === 'persona' && (
        <svg viewBox="0 0 120 120" fill="none" className="h-full w-full drop-shadow-2xl">
          <defs>
            <linearGradient id="crest-bg" x1="20" y1="16" x2="100" y2="104" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="45%" stopColor="#FF7133" />
              <stop offset="100%" stopColor="#7C2D12" />
            </linearGradient>
          </defs>
          <path d="M60 12 L98 28 V60 C98 84 78 99 60 108 C42 99 22 84 22 60 V28 Z" fill="url(#crest-bg)" stroke="#FFF" strokeOpacity="0.45" strokeWidth="2" />
          <path d="M60 22 L88 34 V58 C88 76 74 88 60 95 C46 88 32 76 32 58 V34 Z" fill="#111318" fillOpacity="0.55" />
          <path d="M46 60 L56 70 L76 48" stroke="#FDE68A" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </motion.div>
  );
}
