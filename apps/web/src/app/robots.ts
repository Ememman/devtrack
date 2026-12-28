import type { MetadataRoute } from 'next';

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ||
  'https://devtrack-dun-gamma.vercel.app';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/workflow',
          '/features',
          '/privacy-architecture',
          '/ecosystem',
          '/privacy-policy',
          '/terms',
        ],
        disallow: [
          '/dashboard',
          '/activity',
          '/productivity',
          '/inbox',
          '/ci-metrics',
          '/calendar',
          '/repositories',
          '/commits',
          '/pull-requests',
          '/issues',
          '/technologies',
          '/projects',
          '/journal',
          '/standup',
          '/focus-sessions',
          '/goals',
          '/achievements',
          '/wrapped',
          '/ai-summaries',
          '/snippets',
          '/toolbox',
          '/privacy',
          '/settings',
          '/login',
          '/register',
          '/oauth',
          '/api',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
