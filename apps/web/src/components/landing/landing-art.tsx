'use client';

/**
 * Geometric mosaic SVG illustrations inspired by retro-modern pixel blocks,
 * custom-crafted for DevTrack's three product pillars.
 */

export function VelocityMosaicArt() {
  return (
    <svg
      viewBox="0 0 260 180"
      role="img"
      aria-label="GitHub commit velocity mosaic"
      className="h-auto w-full max-w-[200px] rounded-xl shadow-2xl sm:max-w-[260px] md:max-w-[300px]"
    >
      <rect width="260" height="180" rx="12" fill="#FF6B35" />
      <rect y="156" width="260" height="24" fill="#5A0F1A" />
      {/* Outer warm pink/peach stepped pyramid */}
      <rect x="92" y="18" width="76" height="26" fill="#FFB088" />
      <rect x="68" y="44" width="124" height="28" fill="#FFB088" />
      <rect x="44" y="72" width="172" height="28" fill="#FFB088" />
      <rect x="20" y="100" width="220" height="30" fill="#FFB088" />
      <rect x="0" y="130" width="260" height="26" fill="#FF9266" />
      {/* Inner emerald/lime contribution peak */}
      <rect x="112" y="44" width="36" height="28" fill="#9AE630" />
      <rect x="90" y="72" width="80" height="28" fill="#9AE630" />
      <rect x="66" y="100" width="128" height="30" fill="#9AE630" />
      <rect x="42" y="130" width="176" height="26" fill="#7ED321" />
      <rect x="82" y="156" width="96" height="24" fill="#7ED321" />
    </svg>
  );
}

export function FocusMatrixArt() {
  const cells: Array<{ x: number; y: number; w: number; h: number; fill: string }> = [
    { x: 26, y: 12, w: 30, h: 24, fill: '#38F2A6' },
    { x: 56, y: 12, w: 30, h: 24, fill: '#0C4A6E' },
    { x: 86, y: 12, w: 30, h: 24, fill: '#38BDF8' },
    { x: 116, y: 12, w: 30, h: 24, fill: '#0F294A' },
    { x: 146, y: 12, w: 30, h: 24, fill: '#FACC15' },
    { x: 176, y: 12, w: 30, h: 24, fill: '#38F2A6' },
    { x: 206, y: 12, w: 30, h: 24, fill: '#FACC15' },

    { x: 56, y: 66, w: 30, h: 28, fill: '#0E4C75' },
    { x: 116, y: 66, w: 30, h: 28, fill: '#FACC15' },
    { x: 176, y: 66, w: 30, h: 28, fill: '#38F2A6' },

    { x: 26, y: 94, w: 30, h: 28, fill: '#0B3558' },
    { x: 56, y: 94, w: 30, h: 28, fill: '#0F6292' },
    { x: 86, y: 94, w: 30, h: 28, fill: '#38F2A6' },
    { x: 116, y: 94, w: 30, h: 28, fill: '#FDE047' },
    { x: 146, y: 94, w: 30, h: 28, fill: '#7DD3FC' },
    { x: 176, y: 94, w: 30, h: 28, fill: '#38F2A6' },
    { x: 206, y: 94, w: 30, h: 28, fill: '#1D84B5' },

    { x: 26, y: 122, w: 96, h: 28, fill: '#FACC15' },
    { x: 122, y: 122, w: 34, h: 28, fill: '#0B3558' },
    { x: 156, y: 122, w: 80, h: 28, fill: '#38F2A6' },

    { x: 26, y: 150, w: 150, h: 18, fill: '#0E4C75' },
    { x: 176, y: 150, w: 60, h: 18, fill: '#0B2447' },
  ];

  return (
    <svg
      viewBox="0 0 260 180"
      role="img"
      aria-label="Focus sessions and desktop telemetry mosaic"
      className="h-auto w-full max-w-[200px] rounded-xl shadow-2xl sm:max-w-[260px] md:max-w-[300px]"
    >
      <rect width="260" height="180" rx="12" fill="#0EA5E9" />
      {cells.map((c, idx) => (
        <rect key={idx} x={c.x} y={c.y} width={c.w} height={c.h} fill={c.fill} />
      ))}
    </svg>
  );
}

export function PrivacyBarsArt() {
  const rows = [
    { y: 18, barW: 112, fill: '#F472B6' },
    { y: 58, barW: 54, fill: '#A3E635' },
    { y: 98, barW: 154, fill: '#FF7133' },
    { y: 138, barW: 102, fill: '#A3E635' },
  ];

  return (
    <svg
      viewBox="0 0 260 180"
      role="img"
      aria-label="Local-first redaction and privacy controls mosaic"
      className="h-auto w-full max-w-[200px] rounded-xl shadow-2xl sm:max-w-[260px] md:max-w-[300px]"
    >
      <rect width="260" height="180" rx="12" fill="#6D28D9" />
      {rows.map((r, idx) => (
        <g key={idx}>
          <rect x="26" y={r.y} width="26" height="24" fill="#FACC15" />
          <rect x="74" y={r.y} width={r.barW} height="24" fill={r.fill} />
        </g>
      ))}
    </svg>
  );
}
