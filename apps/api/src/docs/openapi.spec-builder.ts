export function buildOpenApiDocument() {
  return {
    openapi: '3.1.0',
    info: {
      title: 'DevTrack API',
      version: '1.0.0',
      description:
        'Developer Journey, GitHub Activity & Desktop Productivity API. All protected endpoints require Bearer JWT or scoped Personal Access Token (`dt_pat_*`); device sync endpoints require `X-Device-Token`.',
    },
    servers: [
      { url: '/api/v1', description: 'Same-origin Next.js rewrite proxy' },
      { url: 'https://devtrack-vqsz.onrender.com/api/v1', description: 'Production API (Render)' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Short-lived in-memory JWT access token or `dt_pat_*` Personal Access Token',
        },
        deviceToken: {
          type: 'apiKey',
          in: 'header',
          name: 'X-Device-Token',
          description: 'Per-device desktop companion token (`dt_dev_*`)',
        },
        stepUpPassword: {
          type: 'apiKey',
          in: 'header',
          name: 'X-Step-Up-Password',
          description: 'Step-up password header for sensitive actions (never sent in URLs)',
        },
        stepUpTotp: {
          type: 'apiKey',
          in: 'header',
          name: 'X-Step-Up-Totp',
          description: '6-digit TOTP 2FA header for sensitive actions (never sent in URLs)',
        },
      },
    },
    paths: {
      '/health': {
        get: {
          tags: ['Health'],
          summary: 'Liveness probe with DB status and GitHub sync freshness',
          responses: { '200': { description: 'Service status snapshot' } },
        },
      },
      '/health/ready': {
        get: {
          tags: ['Health'],
          summary: 'Readiness probe (200 if MongoDB ping succeeds, 503 otherwise)',
          responses: {
            '200': { description: 'Database connected and ready' },
            '503': { description: 'Database unavailable' },
          },
        },
      },
      '/health/metrics': {
        get: {
          tags: ['Health'],
          summary: 'Operational non-PII counters (requires X-Metrics-Secret in production)',
          responses: {
            '200': { description: 'Metrics snapshot' },
            '401': { description: 'Missing or invalid X-Metrics-Secret' },
          },
        },
      },
      '/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Register a new account and issue rotating HttpOnly refresh cookie',
          responses: { '201': { description: 'Account created' } },
        },
      },
      '/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Authenticate with email/password (+ optional TOTP code)',
          responses: { '200': { description: 'Authenticated session' } },
        },
      },
      '/auth/refresh': {
        post: {
          tags: ['Auth'],
          summary: 'Rotate refresh token (double-submit CSRF required for cookie auth)',
          responses: { '200': { description: 'Rotated tokens' } },
        },
      },
      '/github/sync': {
        post: {
          tags: ['GitHub'],
          security: [{ bearerAuth: [] }],
          summary: 'Trigger incremental rate-limit-aware GitHub sync under MongoDB SyncLock',
          responses: { '200': { description: 'Sync completed or already in progress' } },
        },
      },
      '/desktop/sync': {
        post: {
          tags: ['Desktop'],
          security: [{ deviceToken: [] }],
          summary: 'Ingest desktop/browser activity segments with X-Idempotency-Key & explicit opt-in enforcement',
          responses: { '201': { description: 'Batch ingested or deduplicated' } },
        },
      },
      '/productivity/summary': {
        get: {
          tags: ['Productivity'],
          security: [{ bearerAuth: [] }],
          summary: 'Timezone & DST-safe daily/weekly/monthly productivity summary',
          responses: { '200': { description: 'Productivity summary' } },
        },
      },
      '/wrapped/monthly': {
        get: {
          tags: ['Wrapped'],
          security: [{ bearerAuth: [] }],
          summary: 'Generate or retrieve timezone-aligned Monthly Wrapped report',
          responses: { '200': { description: 'Monthly Wrapped snapshot' } },
        },
      },
      '/wrapped/yearly': {
        get: {
          tags: ['Wrapped'],
          security: [{ bearerAuth: [] }],
          summary: 'Generate or retrieve timezone-aligned Yearly Wrapped report',
          responses: { '200': { description: 'Yearly Wrapped snapshot' } },
        },
      },
      '/settings/export': {
        get: {
          tags: ['Settings & Privacy'],
          security: [{ bearerAuth: [] }, { stepUpPassword: [] }, { stepUpTotp: [] }],
          summary: 'Export user datasets (JSON) with truncation metadata; requires step-up auth',
          responses: { '200': { description: 'JSON archive with truncation summary' } },
        },
      },
      '/settings/export/csv': {
        get: {
          tags: ['Settings & Privacy'],
          security: [{ bearerAuth: [] }, { stepUpPassword: [] }, { stepUpTotp: [] }],
          summary: 'Export CSV dataset with formula-injection protection and X-Export-Truncated headers',
          responses: { '200': { description: 'RFC 4180 CSV download' } },
        },
      },
      '/settings/api-keys': {
        get: {
          tags: ['Settings & Privacy'],
          security: [{ bearerAuth: [] }],
          summary: 'List active Personal Access Tokens (PATs)',
          responses: { '200': { description: 'PAT metadata list' } },
        },
        post: {
          tags: ['Settings & Privacy'],
          security: [{ bearerAuth: [] }, { stepUpPassword: [] }, { stepUpTotp: [] }],
          summary: 'Create a scoped PAT (`dt_pat_*`); requires step-up auth',
          responses: { '201': { description: 'Created PAT and one-time secret' } },
        },
      },
      '/settings/account': {
        delete: {
          tags: ['Settings & Privacy'],
          security: [{ bearerAuth: [] }, { stepUpPassword: [] }, { stepUpTotp: [] }],
          summary: 'Permanently cascade-delete account and all user-scoped collections; requires DELETE + step-up',
          responses: { '200': { description: 'Account erased' } },
        },
      },
    },
  };
}
