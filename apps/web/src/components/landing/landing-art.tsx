'use client';

/**
 * Geometric mosaic SVG illustrations inspired by retro-modern pixel blocks,
 * custom-crafted for DevTrack's sticky-scroll feature pillars.
 */

const ART_CLASS =
  'h-auto w-full max-w-[240px] rounded-xl shadow-2xl sm:max-w-[290px] md:max-w-[320px]';

/* ---------- Pillar 1 (Ember / Crimson): GitHub Velocity ---------- */

export function VelocityMosaicArt() {
  return (
    <svg
      viewBox="0 0 260 180"
      role="img"
      aria-label="GitHub commit velocity mosaic"
      className={ART_CLASS}
    >
      <rect width="260" height="180" rx="12" fill="#FF6B35" />
      <rect y="156" width="260" height="24" fill="#5A0F1A" />
      <rect x="92" y="18" width="76" height="26" fill="#FFB088" />
      <rect x="68" y="44" width="124" height="28" fill="#FFB088" />
      <rect x="44" y="72" width="172" height="28" fill="#FFB088" />
      <rect x="20" y="100" width="220" height="30" fill="#FFB088" />
      <rect x="0" y="130" width="260" height="26" fill="#FF9266" />
      <rect x="112" y="44" width="36" height="28" fill="#9AE630" />
      <rect x="90" y="72" width="80" height="28" fill="#9AE630" />
      <rect x="66" y="100" width="128" height="30" fill="#9AE630" />
      <rect x="42" y="130" width="176" height="26" fill="#7ED321" />
      <rect x="82" y="156" width="96" height="24" fill="#7ED321" />
    </svg>
  );
}

export function BracketsMosaicArt() {
  return (
    <svg
      viewBox="0 0 260 180"
      role="img"
      aria-label="Real-time repository sync brackets mosaic"
      className={ART_CLASS}
    >
      <rect width="260" height="180" rx="12" fill="#FF5E3A" />
      {/* Center obsidian core */}
      <rect x="104" y="64" width="52" height="52" fill="#5A0F1A" />
      {/* Left pink stepped bracket */}
      <rect x="76" y="16" width="24" height="26" fill="#F9A8D4" />
      <rect x="52" y="42" width="24" height="26" fill="#F9A8D4" />
      <rect x="28" y="68" width="24" height="44" fill="#F9A8D4" />
      <rect x="52" y="112" width="24" height="26" fill="#F9A8D4" />
      <rect x="76" y="138" width="24" height="26" fill="#F9A8D4" />
      {/* Right lime stepped bracket */}
      <rect x="160" y="16" width="24" height="26" fill="#9AE630" />
      <rect x="184" y="42" width="24" height="26" fill="#9AE630" />
      <rect x="208" y="68" width="24" height="44" fill="#9AE630" />
      <rect x="184" y="112" width="24" height="26" fill="#9AE630" />
      <rect x="160" y="138" width="24" height="26" fill="#9AE630" />
    </svg>
  );
}

export function BarsMosaicArt() {
  return (
    <svg
      viewBox="0 0 260 180"
      role="img"
      aria-label="PR velocity and daily rollup bars mosaic"
      className={ART_CLASS}
    >
      <rect width="260" height="180" rx="12" fill="#FF5E3A" />
      {/* Lower dark foundation */}
      <rect y="102" width="260" height="78" fill="#5A0F1A" />
      {/* Upper lime velocity bars */}
      <rect x="26" y="54" width="56" height="48" fill="#9AE630" />
      <rect x="102" y="14" width="56" height="88" fill="#9AE630" />
      <rect x="178" y="34" width="56" height="68" fill="#9AE630" />
      {/* Lower pink mirrored columns */}
      <rect x="0" y="102" width="24" height="78" fill="#F9A8D4" />
      <rect x="78" y="102" width="24" height="78" fill="#F9A8D4" />
      <rect x="156" y="102" width="24" height="78" fill="#F9A8D4" />
      <rect x="236" y="102" width="24" height="78" fill="#F9A8D4" />
    </svg>
  );
}

/* ---------- Pillar 2 (Cobalt / Cyan): Desktop & Focus ---------- */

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
      className={ART_CLASS}
    >
      <rect width="260" height="180" rx="12" fill="#0EA5E9" />
      {cells.map((c, idx) => (
        <rect key={idx} x={c.x} y={c.y} width={c.w} height={c.h} fill={c.fill} />
      ))}
    </svg>
  );
}

export function PulseGridArt() {
  return (
    <svg
      viewBox="0 0 260 180"
      role="img"
      aria-label="Floating Pomodoro focus timer pulse grid"
      className={ART_CLASS}
    >
      <rect width="260" height="180" rx="12" fill="#0284C7" />
      <rect x="24" y="24" width="212" height="132" rx="8" fill="#0B2447" />
      <rect x="44" y="44" width="44" height="44" fill="#38BDF8" />
      <rect x="108" y="44" width="44" height="44" fill="#FACC15" />
      <rect x="172" y="44" width="44" height="44" fill="#38F2A6" />
      <rect x="44" y="106" width="108" height="28" fill="#FF7133" />
      <rect x="168" y="106" width="48" height="28" fill="#7DD3FC" />
    </svg>
  );
}

export function QueueBlocksArt() {
  return (
    <svg
      viewBox="0 0 260 180"
      role="img"
      aria-label="Offline-first queue and idempotent sync blocks"
      className={ART_CLASS}
    >
      <rect width="260" height="180" rx="12" fill="#0369A1" />
      <rect x="24" y="26" width="128" height="26" fill="#38F2A6" />
      <rect x="168" y="26" width="68" height="26" fill="#0B2447" />
      <rect x="24" y="64" width="84" height="26" fill="#FACC15" />
      <rect x="124" y="64" width="112" height="26" fill="#7DD3FC" />
      <rect x="24" y="102" width="160" height="26" fill="#38BDF8" />
      <rect x="198" y="102" width="38" height="26" fill="#38F2A6" />
      <rect x="24" y="140" width="212" height="18" fill="#0B2447" />
    </svg>
  );
}

/* ---------- Pillar 3 (Violet): Privacy & Security ---------- */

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
      className={ART_CLASS}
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

export function ShieldMosaicArt() {
  return (
    <svg
      viewBox="0 0 260 180"
      role="img"
      aria-label="AES-256-GCM encryption and TOTP 2FA shield"
      className={ART_CLASS}
    >
      <rect width="260" height="180" rx="12" fill="#5B21B6" />
      <rect x="70" y="22" width="120" height="28" fill="#C4B5FD" />
      <rect x="50" y="50" width="160" height="36" fill="#A3E635" />
      <rect x="70" y="86" width="120" height="34" fill="#FF7133" />
      <rect x="96" y="120" width="68" height="24" fill="#FACC15" />
      <rect x="116" y="144" width="28" height="18" fill="#F472B6" />
    </svg>
  );
}

export function VaultGridArt() {
  return (
    <svg
      viewBox="0 0 260 180"
      role="img"
      aria-label="Retention compaction and full cascade deletion vault"
      className={ART_CLASS}
    >
      <rect width="260" height="180" rx="12" fill="#4C1D95" />
      <rect x="28" y="26" width="94" height="56" fill="#A3E635" />
      <rect x="138" y="26" width="94" height="56" fill="#F472B6" />
      <rect x="28" y="98" width="94" height="56" fill="#FF7133" />
      <rect x="138" y="98" width="94" height="56" fill="#FACC15" />
    </svg>
  );
}
