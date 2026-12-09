import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV === 'development';

const nextConfig: NextConfig = {
  distDir: isDev ? '.next-dev' : '.next',
  reactStrictMode: true,
  transpilePackages: [
    '@devtrack/shared-types',
    '@devtrack/shared-utils',
    '@devtrack/validation',
  ],
};

export default nextConfig;
