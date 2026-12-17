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
        ],
      },
    ];
  },
};

export default nextConfig;
