import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    '@devtrack/shared-types',
    '@devtrack/shared-utils',
    '@devtrack/validation',
  ],
};

export default nextConfig;
