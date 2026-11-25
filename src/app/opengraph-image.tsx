import { ImageResponse } from 'next/og';

import { SITE } from '@/lib/site';

export const runtime = 'edge';
export const alt = `${SITE.name} - ${SITE.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        background: '#141218',
        padding: '72px 80px',
        position: 'relative',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: -180,
          right: -140,
          width: 620,
          height: 620,
          borderRadius: 620,
          background: 'radial-gradient(circle at 50% 50%, #2d2d5d 0%, #1b1b38 55%, #141218 100%)',
        }}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
        <svg width="56" height="56" viewBox="0 0 64 64">
          <defs>
            <linearGradient id="face-left" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0" stopColor="#2f7fe0" />
              <stop offset="1" stopColor="#7eb7ff" />
            </linearGradient>
            <linearGradient id="face-right" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0f2f5f" />
              <stop offset="1" stopColor="#1a4a88" />
            </linearGradient>
            <linearGradient id="face-front-left" x1="0.2" y1="0" x2="0.8" y2="1">
              <stop offset="0" stopColor="#2b6fd4" />
              <stop offset="1" stopColor="#1c58b4" />
            </linearGradient>
            <linearGradient id="face-front-right" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#1e5bb8" />
              <stop offset="1" stopColor="#154a98" />
            </linearGradient>
          </defs>
          <path d="M32 6 4 44 32 36Z" fill="url(#face-left)" />
          <path d="M32 6 60 44 32 36Z" fill="url(#face-right)" />
          <path d="M4 44 32 58 32 36Z" fill="url(#face-front-left)" />
          <path d="M60 44 32 58 32 36Z" fill="url(#face-front-right)" />
        </svg>
        <div
          style={{
            fontSize: 34,
            letterSpacing: 10,
            color: '#e6e0e9',
            fontWeight: 700,
          }}
        >
          PYRAMID
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div
          style={{
            fontSize: 76,
            lineHeight: 1.05,
            color: '#ffffff',
            fontWeight: 700,
            letterSpacing: -2,
            maxWidth: 900,
          }}
        >
          {SITE.tagline}
        </div>
        <div
          style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 28, color: '#b3abbd' }}
        >
          <span>{SITE.location}</span>
          <span style={{ color: '#4f7cff' }}>·</span>
          <span>{new URL(SITE.url).host}</span>
        </div>
      </div>
    </div>,
    size,
  );
}
