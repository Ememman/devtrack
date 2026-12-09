'use client';

import * as React from 'react';
import { motion } from 'framer-motion';

interface DevTrackLogoProps extends React.SVGProps<SVGSVGElement> {
  variant?: 'badge' | 'glyph';
  animated?: boolean;
}

export const DevTrackLogo = ({
  variant = 'badge',
  animated = false,
  className = 'w-full h-full',
  ...props
}: DevTrackLogoProps) => {
  const uid = React.useId().replace(/:/g, '');
  const id = (name: string) => `dt-ember-${name}-${uid}`;

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <defs>
        {/* Ambient ember radial glow */}
        <radialGradient id={id('glow')} cx="50%" cy="48%" r="48%">
          <stop offset="0%" stopColor="#FF7133" stopOpacity="0.34" />
          <stop offset="60%" stopColor="#7C2D12" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#111318" stopOpacity="0" />
        </radialGradient>

        {/* Top 3D obsidian-ember glossy face */}
        <linearGradient
          id={id('top-face')}
          x1="14"
          y1="14"
          x2="86"
          y2="56"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFD2BC" />
          <stop offset="22%" stopColor="#FF8957" />
          <stop offset="56%" stopColor="#FF7133" />
          <stop offset="85%" stopColor="#D94D1B" />
          <stop offset="100%" stopColor="#7C2D12" />
        </linearGradient>

        {/* Upper specular glass sheen */}
        <linearGradient
          id={id('top-sheen')}
          x1="50"
          y1="14"
          x2="50"
          y2="46"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.58" />
          <stop offset="55%" stopColor="#FFD2BC" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        {/* Left 3D isometric obsidian face */}
        <linearGradient
          id={id('left-face')}
          x1="14"
          y1="36"
          x2="50"
          y2="86"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#303641" />
          <stop offset="50%" stopColor="#191D24" />
          <stop offset="100%" stopColor="#111318" />
        </linearGradient>

        {/* Right 3D isometric obsidian-ember shaded face */}
        <linearGradient
          id={id('right-face')}
          x1="50"
          y1="54"
          x2="86"
          y2="84"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#232832" />
          <stop offset="55%" stopColor="#15181F" />
          <stop offset="100%" stopColor="#0C0E12" />
        </linearGradient>

        {/* 3D Front bevel rim (ember accent) */}
        <linearGradient
          id={id('bevel-ember')}
          x1="14"
          y1="34"
          x2="86"
          y2="54"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FF8957" />
          <stop offset="50%" stopColor="#FF7133" />
          <stop offset="100%" stopColor="#9A3412" />
        </linearGradient>

        {/* Glowing terminal chevron & pulse bar */}
        <linearGradient
          id={id('glyph')}
          x1="24"
          y1="48"
          x2="76"
          y2="74"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="35%" stopColor="#FFD2BC" />
          <stop offset="75%" stopColor="#FF8957" />
          <stop offset="100%" stopColor="#FF7133" />
        </linearGradient>

        {/* Floating orb highlight */}
        <radialGradient id={id('orb')} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="50%" stopColor="#FFD2BC" />
          <stop offset="100%" stopColor="#FF7133" />
        </radialGradient>

        {/* Drop shadows */}
        <filter id={id('shadow')} x="-25%" y="-25%" width="150%" height="155%">
          <feDropShadow
            dx="0"
            dy="4.5"
            stdDeviation="3.8"
            floodColor="#090B0E"
            floodOpacity="0.48"
          />
        </filter>

        <filter id={id('glyph-shadow')} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow
            dx="0"
            dy="1.8"
            stdDeviation="1.6"
            floodColor="#FF7133"
            floodOpacity="0.35"
          />
        </filter>

        <clipPath id={id('top-clip')}>
          <path d="M 50 14 L 86 34 L 50 54 L 14 34 Z" />
        </clipPath>

        <linearGradient id={id('sheen-sweep')} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.36" />
          <stop offset="55%" stopColor="#FFD2BC" stopOpacity="0.44" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {variant === 'badge' &&
        (animated ? (
          <motion.circle
            cx="50"
            cy="50"
            r="46"
            fill={`url(#${id('glow')})`}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: [0.65, 1, 0.65], scale: [0.96, 1.04, 0.96] }}
            transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '50px 50px' }}
          />
        ) : (
          <circle cx="50" cy="50" r="46" fill={`url(#${id('glow')})`} />
        ))}

      {/* 3D Sculpted Isometric Obsidian & Ember Monolith */}
      <motion.g
        initial={animated ? { opacity: 0, y: 5, scale: 0.92 } : false}
        animate={animated ? { opacity: 1, y: 0, scale: 1 } : undefined}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformOrigin: '50px 50px' }}
      >
        <motion.g
          animate={animated ? { y: [0, -2.2, 0] } : undefined}
          transition={
            animated ? { duration: 4.6, repeat: Infinity, ease: 'easeInOut' } : undefined
          }
          style={{ transformOrigin: '50px 50px' }}
        >
          <g filter={`url(#${id('shadow')})`}>
            {/* Left obsidian cube wall */}
            <path
              d="M 14 34 L 50 54 L 50 86 L 14 66 Z"
              fill={`url(#${id('left-face')})`}
            />
            {/* Right obsidian cube wall */}
            <path
              d="M 50 54 L 86 34 L 86 66 L 50 86 Z"
              fill={`url(#${id('right-face')})`}
            />

            {/* Subtle top cast shadow under ember bevel */}
            <path
              d="M 14 38 L 50 58 L 86 38 L 86 43 L 50 63 L 14 43 Z"
              fill="#000000"
              fillOpacity="0.32"
            />

            {/* 3D Ember Extrusion Rim */}
            <path
              d="M 14 34 L 50 54 L 50 58.5 L 14 38.5 Z"
              fill={`url(#${id('bevel-ember')})`}
            />
            <path
              d="M 50 54 L 86 34 L 86 38.5 L 50 58.5 Z"
              fill="#7C2D12"
            />

            {/* Top Glossy Ember Diamond */}
            <path
              d="M 50 14 L 86 34 L 50 54 L 14 34 Z"
              fill={`url(#${id('top-face')})`}
            />

            {/* Upper Glass Sheen */}
            <path
              d="M 50 14 L 86 34 L 50 40 L 14 34 Z"
              fill={`url(#${id('top-sheen')})`}
            />

            {/* Periodic specular light reflection sweep */}
            {animated && (
              <g clipPath={`url(#${id('top-clip')})`}>
                <motion.rect
                  x="-36"
                  y="10"
                  width="30"
                  height="52"
                  fill={`url(#${id('sheen-sweep')})`}
                  transform="skewX(-22)"
                  initial={{ x: -36, opacity: 0 }}
                  animate={{ x: [-36, 128], opacity: [0, 0.9, 0] }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    repeatDelay: 4.5,
                    ease: 'easeInOut',
                  }}
                />
              </g>
            )}

            {/* Crisp 3D Top Specular Edge */}
            <path
              d="M 17 33.8 L 50 15.6 L 83 33.8"
              stroke="#FFFFFF"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity="0.82"
            />

            {/* Bottom obsidian edge highlight */}
            <path
              d="M 15.5 65.5 L 50 84.8 L 84.5 65.5"
              stroke="#FF8957"
              strokeWidth="1.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity="0.35"
            />
          </g>

          {/* 3D Terminal Chevron (Left Face) & Activity Pulse (Right Face) */}
          <g filter={`url(#${id('glyph-shadow')})`}>
            {/* Terminal '>' on left isometric wall */}
            <path
              d="M 24 52 L 36 62 L 24 66"
              stroke={`url(#${id('glyph')})`}
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Terminal '_' underscore on left wall */}
            <path
              d="M 35 71 L 44 76"
              stroke="#FF8957"
              strokeWidth="3.2"
              strokeLinecap="round"
            />

            {/* Rising developer pulse sparkline on right isometric wall */}
            <path
              d="M 57 72 L 64 63 L 70 66 L 78 52"
              stroke="#35C98A"
              strokeWidth="3.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Glowing ember node on top face */}
            <ellipse
              cx="50"
              cy="34"
              rx="6.2"
              ry="3.6"
              fill={`url(#${id('orb')})`}
            />
            <ellipse
              cx="48.5"
              cy="33.1"
              rx="2.2"
              ry="1.1"
              fill="#FFFFFF"
              fillOpacity="0.9"
            />
          </g>
        </motion.g>
      </motion.g>
    </svg>
  );
};

export const DEVTRACK_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none"><defs><radialGradient id="dt-glow" cx="50%" cy="48%" r="48%"><stop offset="0%" stop-color="#FF7133" stop-opacity="0.34"/><stop offset="60%" stop-color="#7C2D12" stop-opacity="0.14"/><stop offset="100%" stop-color="#111318" stop-opacity="0"/></radialGradient><linearGradient id="dt-top" x1="14" y1="14" x2="86" y2="56" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FFD2BC"/><stop offset="22%" stop-color="#FF8957"/><stop offset="56%" stop-color="#FF7133"/><stop offset="85%" stop-color="#D94D1B"/><stop offset="100%" stop-color="#7C2D12"/></linearGradient><linearGradient id="dt-sheen" x1="50" y1="14" x2="50" y2="46" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.58"/><stop offset="55%" stop-color="#FFD2BC" stop-opacity="0.16"/><stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient><linearGradient id="dt-left" x1="14" y1="36" x2="50" y2="86" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#303641"/><stop offset="50%" stop-color="#191D24"/><stop offset="100%" stop-color="#111318"/></linearGradient><linearGradient id="dt-right" x1="50" y1="54" x2="86" y2="84" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#232832"/><stop offset="55%" stop-color="#15181F"/><stop offset="100%" stop-color="#0C0E12"/></linearGradient><linearGradient id="dt-bevel" x1="14" y1="34" x2="86" y2="54" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FF8957"/><stop offset="50%" stop-color="#FF7133"/><stop offset="100%" stop-color="#9A3412"/></linearGradient><linearGradient id="dt-glyph" x1="24" y1="48" x2="76" y2="74" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="35%" stop-color="#FFD2BC"/><stop offset="75%" stop-color="#FF8957"/><stop offset="100%" stop-color="#FF7133"/></linearGradient><radialGradient id="dt-orb" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="50%" stop-color="#FFD2BC"/><stop offset="100%" stop-color="#FF7133"/></radialGradient><filter id="dt-shadow" x="-25%" y="-25%" width="150%" height="155%"><feDropShadow dx="0" dy="4.5" stdDeviation="3.8" flood-color="#090B0E" flood-opacity="0.48"/></filter></defs><circle cx="50" cy="50" r="46" fill="url(#dt-glow)"/><g filter="url(#dt-shadow)"><path d="M 14 34 L 50 54 L 50 86 L 14 66 Z" fill="url(#dt-left)"/><path d="M 50 54 L 86 34 L 86 66 L 50 86 Z" fill="url(#dt-right)"/><path d="M 14 34 L 50 54 L 50 58.5 L 14 38.5 Z" fill="url(#dt-bevel)"/><path d="M 50 54 L 86 34 L 86 38.5 L 50 58.5 Z" fill="#7C2D12"/><path d="M 50 14 L 86 34 L 50 54 L 14 34 Z" fill="url(#dt-top)"/><path d="M 50 14 L 86 34 L 50 40 L 14 34 Z" fill="url(#dt-sheen)"/><path d="M 17 33.8 L 50 15.6 L 83 33.8" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.82"/></g><path d="M 24 52 L 36 62 L 24 66" stroke="url(#dt-glyph)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M 35 71 L 44 76" stroke="#FF8957" stroke-width="3.2" stroke-linecap="round"/><path d="M 57 72 L 64 63 L 70 66 L 78 52" stroke="#35C98A" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="50" cy="34" rx="6.2" ry="3.6" fill="url(#dt-orb)"/><ellipse cx="48.5" cy="33.1" rx="2.2" ry="1.1" fill="#FFFFFF" fill-opacity="0.9"/></svg>`;

export const DEVTRACK_FAVICON_DATA_URI = `data:image/svg+xml,${encodeURIComponent(DEVTRACK_LOGO_SVG)}`;

export default DevTrackLogo;
