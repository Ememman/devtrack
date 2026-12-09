# DevTrack Production Deployment Guide (Vercel + Render + Custom Domain)

## Recommended Production Topology

- **Frontend (`apps/web`)**: **Vercel** → `https://devtrack.yourdomain.com` (or `https://your-app.vercel.app`)
- **Backend (`apps/api`)**: **Render** (using `render.yaml`) → `https://api.yourdomain.com` (or `https://devtrack-api.onrender.com`)
- **Database**: **MongoDB Atlas**
- **Desktop Companion (`apps/desktop`)**: Runs locally on your Windows machine, pointing its **API Base URL** to `https://api.yourdomain.com/api/v1` (or `https://devtrack-api.onrender.com/api/v1`).

---

## 1. Deploy Backend (`apps/api`) on Render

1. Push your repo to GitHub and create a new **Blueprint** or **Web Service** on [Render](https://render.com/) using `render.yaml`.
2. Set these **Environment Variables** in Render (replace domains with yours):
   - `NODE_ENV=production`
   - `API_PORT=4000` (Render sets `PORT`, or map `API_PORT` to match)
   - `API_PREFIX=api/v1`
   - `MONGODB_URI=mongodb+srv://...` *(rotate your Atlas password before going live!)*
   - `MONGODB_DB_NAME=devtrack`
   - `FRONTEND_URL=https://devtrack.yourdomain.com`
   - `CORS_ORIGINS=https://devtrack.yourdomain.com` *(comma-separate multiple origins if needed)*
   - `JWT_ACCESS_SECRET=<random 64-char hex>`
   - `JWT_REFRESH_SECRET=<random 64-char hex>`
   - `ENCRYPTION_KEY=<random 64-char hex for AES-256-GCM>`
   - `GOOGLE_CLIENT_ID=...`
   - `GOOGLE_CLIENT_SECRET=...`
   - `GOOGLE_CALLBACK_URL=https://api.yourdomain.com/api/v1/auth/google/callback`
   - `GITHUB_CLIENT_ID=...`
   - `GITHUB_CLIENT_SECRET=...`
   - `GITHUB_CALLBACK_URL=https://api.yourdomain.com/api/v1/auth/github/callback`
   - `GITHUB_WEBHOOK_SECRET=<random 64-char hex>`

> **Note on Render Port**: Render automatically injects `PORT`. In `apps/api/src/main.ts`, `process.env.PORT || API_PORT` is respected.

---

## 2. Deploy Frontend (`apps/web`) on Vercel

1. Import your GitHub repository in [Vercel](https://vercel.com/).
2. Set **Root Directory** to `apps/web`.
3. Vercel auto-detects `pnpm` monorepos; verify:
   - **Install Command**: `pnpm install`
   - **Build Command**: `cd ../.. && pnpm build:packages && pnpm build:web`
4. Add **Environment Variables**:
   - `NEXT_PUBLIC_APP_NAME=DevTrack`
   - `NEXT_PUBLIC_APP_URL=https://devtrack.yourdomain.com`
   - `NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api/v1`

---

## 3. Custom Domain DNS Records

| Record | Host / Name | Target |
| --- | --- | --- |
| `CNAME` | `devtrack` (or `@` ALIAS) | `cname.vercel-dns.com` |
| `CNAME` | `api` | `devtrack-api.onrender.com` |

Both Vercel and Render automatically provision free HTTPS/TLS certificates once DNS propagates.

---

## 4. Update External Services for Production

1. **Google Cloud Console (Google Auth Platform → Clients)**:
   - Add **Authorized redirect URI**: `https://api.yourdomain.com/api/v1/auth/google/callback`
   - Publish the app from "Testing" to "Production" if you want other users to sign in.
2. **GitHub OAuth App**:
   - Create a separate Production OAuth App (GitHub only allows 1 callback URL per OAuth App, or add your production URL under Redirect URIs):
     - **Homepage URL**: `https://devtrack.yourdomain.com`
     - **Callback URL**: `https://api.yourdomain.com/api/v1/auth/github/callback`
3. **GitHub Webhooks (Optional 24/7 Real-time Push Events)**:
   - Payload URL: `https://api.yourdomain.com/api/v1/webhooks/github`
   - Content type: `application/json`
   - Secret: match `GITHUB_WEBHOOK_SECRET`
4. **MongoDB Atlas → Network Access**:
   - Allow Render's outbound IPs (or `0.0.0.0/0` with strong unique DB credentials).
5. **Electron Desktop Companion**:
   - Change **API Base URL** from `http://localhost:4000/api/v1` to `https://api.yourdomain.com/api/v1` and paste your production device token.
