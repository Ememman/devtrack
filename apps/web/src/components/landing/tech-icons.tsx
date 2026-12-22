'use client';

import type { ReactNode } from 'react';

export interface TechStackItem {
  id: string;
  name: string;
  accent: string;
  icon: ReactNode;
}

/**
 * Crisp inline brand-styled SVG icons for every language, library,
 * and framework featured in DevTrack's tech marquee — zero external CDN calls.
 */
export const TECH_STACK_ITEMS: TechStackItem[] = [
  {
    id: 'typescript',
    name: 'TypeScript',
    accent: '#3178C6',
    icon: (
      <svg viewBox="0 0 24 24" className="h-15 w-15" aria-hidden="true">
        <rect width="24" height="24" rx="4" fill="#3178C6" />
        <text
          x="12.5"
          y="17.5"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="10.5"
          fontWeight="800"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          TS
        </text>
      </svg>
    ),
  },
  {
    id: 'nextjs',
    name: 'Next.js 15',
    accent: '#FFFFFF',
    icon: (
      <svg viewBox="0 0 24 24" className="h-15 w-15" aria-hidden="true">
        <circle cx="12" cy="12" r="10.5" fill="currentColor" opacity="0.14" stroke="currentColor" strokeWidth="1.4" />
        <path d="M8.5 16.2V7.8L16.5 18.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M15.5 7.8V13.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'react',
    name: 'React 19',
    accent: '#61DAFB',
    icon: (
      <svg viewBox="0 0 24 24" className="h-15 w-15" aria-hidden="true">
        <circle cx="12" cy="12" r="2.1" fill="#61DAFB" />
        <ellipse cx="12" cy="12" rx="9.5" ry="3.8" fill="none" stroke="#61DAFB" strokeWidth="1.4" />
        <ellipse cx="12" cy="12" rx="9.5" ry="3.8" fill="none" stroke="#61DAFB" strokeWidth="1.4" transform="rotate(60 12 12)" />
        <ellipse cx="12" cy="12" rx="9.5" ry="3.8" fill="none" stroke="#61DAFB" strokeWidth="1.4" transform="rotate(120 12 12)" />
      </svg>
    ),
  },
  {
    id: 'nestjs',
    name: 'NestJS 11',
    accent: '#E0234E',
    icon: (
      <svg viewBox="0 0 24 24" className="h-15 w-15" aria-hidden="true">
        <path
          d="M12 2.5C6.8 2.5 3 6.4 3 11.4c0 4.6 3.5 8.9 8.7 9.9 3.6.7 7.2-.9 8.8-3.8-2.2 1.2-5 1.1-7-.4-2.3-1.7-2.7-4.8-1-6.9 1.3-1.6 3.6-2 5.3-1-.5-3.8-2.9-6.7-5.8-6.7z"
          fill="#E0234E"
        />
        <circle cx="15.2" cy="11.4" r="1.4" fill="#FFFFFF" />
      </svg>
    ),
  },
  {
    id: 'mongodb',
    name: 'MongoDB',
    accent: '#47A248',
    icon: (
      <svg viewBox="0 0 24 24" className="h-15 w-15" aria-hidden="true">
        <path
          d="M12 2.2c-.5 1.5-5.2 5.4-5.2 11.1 0 3.7 2.4 6.2 4.6 7.3l.6 1.2.6-1.2c2.2-1.1 4.6-3.6 4.6-7.3C17.2 7.6 12.5 3.7 12 2.2z"
          fill="#47A248"
        />
        <path d="M12 5.5v14.8" stroke="#A7F3D0" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'electron',
    name: 'Electron 35',
    accent: '#9FEAF9',
    icon: (
      <svg viewBox="0 0 24 24" className="h-15 w-15" aria-hidden="true">
        <circle cx="12" cy="12" r="2.2" fill="#47848F" />
        <ellipse cx="12" cy="12" rx="9" ry="4.2" fill="none" stroke="#9FEAF9" strokeWidth="1.4" transform="rotate(-30 12 12)" />
        <ellipse cx="12" cy="12" rx="9" ry="4.2" fill="none" stroke="#9FEAF9" strokeWidth="1.4" transform="rotate(30 12 12)" />
        <circle cx="19.5" cy="8" r="1.5" fill="#9FEAF9" />
        <circle cx="4.5" cy="16" r="1.5" fill="#9FEAF9" />
      </svg>
    ),
  },
  {
    id: 'tailwind',
    name: 'Tailwind CSS',
    accent: '#06B6D4',
    icon: (
      <svg viewBox="0 0 24 24" className="h-15 w-15" aria-hidden="true">
        <path
          d="M12 6c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35.98 1 2.12 2.15 4.59 2.15 2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.3-.74-1.91-1.35C15.61 7.15 14.47 6 12 6zm-5 6c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35.98 1 2.12 2.15 4.59 2.15 2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.3-.74-1.91-1.35C10.61 13.15 9.47 12 7 12z"
          fill="#06B6D4"
        />
      </svg>
    ),
  },
  {
    id: 'github',
    name: 'GitHub GraphQL',
    accent: '#E2E8F0',
    icon: (
      <svg viewBox="0 0 24 24" className="h-15 w-15 fill-current" aria-hidden="true">
        <path d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-.88-.01-1.72-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.62.07-.62 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.36 1.12 2.94.86.09-.67.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.27 2.75 1.05A9.3 9.3 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.32 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.8-4.57 5.05.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.22 10.22 0 0 0 22 12.23C22 6.58 17.52 2 12 2z" />
      </svg>
    ),
  },
  {
    id: 'python',
    name: 'Python',
    accent: '#3776AB',
    icon: (
      <svg viewBox="0 0 24 24" className="h-15 w-15" aria-hidden="true">
        <path d="M11.9 3c-3.2 0-3 1.4-3 1.4V6h3.1v.6H7.4S5 6.3 5 9.6s2.1 3.2 2.1 3.2h1.3v-1.6s-.1-2.1 2-2.1h3.5s1.9 0 1.9-1.9V4.8S16.1 3 11.9 3z" fill="#3776AB" />
        <circle cx="10.2" cy="4.9" r="0.7" fill="#FFFFFF" />
        <path d="M12.1 21c3.2 0 3-1.4 3-1.4V18H12v-.6h4.6s2.4.3 2.4-3-2.1-3.2-2.1-3.2h-1.3v1.6s.1 2.1-2 2.1h-3.5s-1.9 0-1.9 1.9v2.4S7.9 21 12.1 21z" fill="#FFD43B" />
        <circle cx="13.8" cy="19.1" r="0.7" fill="#1E293B" />
      </svg>
    ),
  },
  {
    id: 'go',
    name: 'Go',
    accent: '#00ADD8',
    icon: (
      <svg viewBox="0 0 24 24" className="h-15 w-15" aria-hidden="true">
        <rect width="24" height="24" rx="5" fill="#00ADD8" fillOpacity="0.16" />
        <text
          x="12"
          y="16"
          textAnchor="middle"
          fill="#00ADD8"
          fontSize="11"
          fontWeight="900"
          fontStyle="italic"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          GO
        </text>
      </svg>
    ),
  },
  {
    id: 'rust',
    name: 'Rust',
    accent: '#F74C00',
    icon: (
      <svg viewBox="0 0 24 24" className="h-15 w-15" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="none" stroke="#F74C00" strokeWidth="2" strokeDasharray="3 1.5" />
        <text
          x="12"
          y="15.8"
          textAnchor="middle"
          fill="#F74C00"
          fontSize="10.5"
          fontWeight="900"
          fontFamily="ui-serif, Georgia, serif"
        >
          R
        </text>
      </svg>
    ),
  },
  {
    id: 'vue',
    name: 'Vue',
    accent: '#42B883',
    icon: (
      <svg viewBox="0 0 24 24" className="h-15 w-15" aria-hidden="true">
        <path d="M2 4h4l6 10.4L18 4h4L12 21 2 4z" fill="#42B883" />
        <path d="M6 4h3.6L12 8.2 14.4 4H18l-6 10.4L6 4z" fill="#35495E" />
      </svg>
    ),
  },
  {
    id: 'nodejs',
    name: 'Node.js',
    accent: '#5FA04E',
    icon: (
      <svg viewBox="0 0 24 24" className="h-15 w-15" aria-hidden="true">
        <polygon points="12,2.2 20.5,7.1 20.5,16.9 12,21.8 3.5,16.9 3.5,7.1" fill="#5FA04E" fillOpacity="0.2" stroke="#5FA04E" strokeWidth="1.6" />
        <text
          x="12"
          y="15.2"
          textAnchor="middle"
          fill="#5FA04E"
          fontSize="8.5"
          fontWeight="800"
          fontFamily="ui-monospace, monospace"
        >
          JS
        </text>
      </svg>
    ),
  },
  {
    id: 'docker',
    name: 'Docker',
    accent: '#2496ED',
    icon: (
      <svg viewBox="0 0 24 24" className="h-15 w-15" aria-hidden="true">
        <rect x="6" y="7" width="3" height="2.6" rx="0.4" fill="#2496ED" />
        <rect x="10" y="7" width="3" height="2.6" rx="0.4" fill="#2496ED" />
        <rect x="14" y="7" width="3" height="2.6" rx="0.4" fill="#2496ED" />
        <rect x="10" y="3.8" width="3" height="2.6" rx="0.4" fill="#2496ED" />
        <path d="M3 11.5h15.5c1.6 0 2.5-.8 2.8-1.6.7.9.6 2.6-.6 3.8-1.4 3.4-4.7 5.3-9 5.3-5.2 0-8.7-2.6-8.7-7.5z" fill="#2496ED" />
      </svg>
    ),
  },
];
