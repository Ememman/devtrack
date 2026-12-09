# DevTrack

Personal Developer Journey, GitHub Activity & Desktop Productivity Tracking Platform.

> *"Don't just track how much time I spend coding. Track what I build, what I learn, how I work, where my time goes, and how I evolve as a developer."*

## Monorepo Structure

```
devtrack/
├── apps/
│   ├── web/                  # Next.js App Router dashboard
│   ├── api/                  # NestJS REST API + MongoDB/Mongoose
│   ├── desktop/              # Electron Windows companion (Phase 4)
│   └── browser-extension/    # Chrome/Edge Manifest V3 extension (Phase 5)
├── packages/
│   ├── shared-types/         # Shared TypeScript interfaces
│   ├── shared-utils/         # Shared utilities & default schedule
│   ├── validation/           # Shared Zod validation schemas
│   └── config/               # Shared tsconfig presets
└── docs/                     # Architecture, DB schema, API docs, roadmap
```

## Prerequisites
- Node.js `>= 20`
- pnpm `>= 10`
- MongoDB Atlas URI (or local MongoDB instance)

## Quick Start

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Build shared workspace packages:**
   ```bash
   pnpm build:packages
   ```

3. **Configure environment variables:**
   - Copy `.env.example` to `apps/api/.env` and set `MONGODB_URI`, `JWT_ACCESS_SECRET`, and `JWT_REFRESH_SECRET`.
   - Copy `apps/web/.env.example` to `apps/web/.env.local` (defaults to `http://localhost:4000/api/v1`).

4. **Run the applications:**
   ```bash
   # Run both API and Web in parallel
   pnpm dev

   # Or individually
   pnpm dev:api   # NestJS API on http://localhost:4000/api/v1
   pnpm dev:web   # Next.js Web on http://localhost:3000
   ```

5. **Run checks & tests:**
   ```bash
   pnpm typecheck
   pnpm test
   pnpm build
   ```

## Documentation
- [System Architecture](./docs/architecture.md)
- [Database Schema](./docs/database-schema.md)
- [API Documentation](./docs/api-documentation.md)
- [GitHub Integration (Phase 2)](./docs/github-integration.md)
- [Desktop & Browser Tracking (Phases 4–5)](./docs/desktop-tracking.md)
- [Development Roadmap](./docs/development-roadmap.md)
