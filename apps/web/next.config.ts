import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV === 'development';

function resolveApiProxyOrigin(): string {
  const explicit = process.env.API_INTERNAL_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, '');

  const publicUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (publicUrl) {
    return publicUrl.replace(/\/api\/v1\/?$/, '').replace(/\/+$/, '');
  }

  return 'http://localhost:4000';
}

const REPORT_ONLY_CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https:",
  "connect-src 'self' https: http://127.0.0.1:47891 http://localhost:47891",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const nextConfig: NextConfig = {
  distDir: isDev ? '.next-dev' : '.next',
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: [
      'lucide-react',
      '@gravity-ui/icons',
      'recharts',
      'framer-motion',
    ],
  },
  transpilePackages: [
    '@devtrack/shared-types',
    '@devtrack/shared-utils',
    '@devtrack/validation',
  ],
  async rewrites() {
    const apiOrigin = resolveApiProxyOrigin();
    return [
      {
        source: '/api/v1/:path*',
        destination: `${apiOrigin}/api/v1/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'Content-Security-Policy-Report-Only',
            value: REPORT_ONLY_CSP,
          },
        ],
      },
    ];
  },
};

export default nextConfig;
