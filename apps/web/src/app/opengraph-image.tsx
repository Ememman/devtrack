import { ImageResponse } from 'next/og';

export const alt = 'DevTrack — Developer Journey & Productivity Analytics';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background:
            'radial-gradient(circle at 75% 25%, rgba(255, 113, 51, 0.24), transparent 52%), linear-gradient(145deg, #0D0F13 0%, #14171D 60%, #191513 100%)',
          color: '#F4F5F7',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              fontSize: '28px',
              fontWeight: 800,
              letterSpacing: '0.04em',
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: 'linear-gradient(180deg, #FF8147 0%, #CC410B 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
                fontSize: '20px',
                fontWeight: 900,
              }}
            >
              DT
            </div>
            <span>
              Dev<span style={{ color: '#FF7133' }}>Track</span>
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              padding: '8px 18px',
              borderRadius: '999px',
              border: '1px solid rgba(255, 113, 51, 0.45)',
              background: 'rgba(255, 113, 51, 0.14)',
              color: '#FF9D70',
              fontSize: '16px',
              fontWeight: 700,
              letterSpacing: '0.14em',
            }}
          >
            PRIVACY-FIRST · 100% OPT-IN
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div
            style={{
              fontSize: '68px',
              fontWeight: 900,
              lineHeight: 1.05,
              letterSpacing: '-0.02em',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <span>Your work.</span>
            <span style={{ color: '#FF7133' }}>Never surveillance.</span>
          </div>
          <div
            style={{
              fontSize: '24px',
              lineHeight: 1.45,
              color: '#98A0AE',
              maxWidth: '920px',
              fontFamily: 'ui-sans-serif, system-ui, sans-serif',
            }}
          >
            24/7 GitHub &amp; CI/DORA analytics, local-redacted desktop &amp; VS Code focus
            telemetry, calendar deep work, and Monthly/Yearly Wrapped.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(255, 255, 255, 0.12)',
            paddingTop: '24px',
            fontSize: '18px',
            color: '#C7CDD8',
          }}
        >
          <div style={{ display: 'flex', gap: '16px' }}>
            <span>Web Dashboard</span>
            <span style={{ color: '#FF7133' }}>·</span>
            <span>Windows Companion</span>
            <span style={{ color: '#FF7133' }}>·</span>
            <span>Chrome/Edge MV3</span>
            <span style={{ color: '#FF7133' }}>·</span>
            <span>VS Code Extension</span>
          </div>
          <span style={{ color: '#FF7133', fontWeight: 700 }}>devtrack</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
