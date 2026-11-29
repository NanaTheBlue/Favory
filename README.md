# Favory

Full-stack TypeScript monorepo boilerplate:
- **API (`apps/api`)**: [Hono](https://hono.dev/) on **Cloudflare Workers** + **Cloudflare D1 (SQLite)** using a **Repository → Service → API** layered architecture
- **Frontend (`apps/web`)**: **React + Vite** on **Cloudflare Pages** organized into modular UI components, custom hooks, and typed Hono RPC (`hc<AppType>`) API services

## Architecture

```text
├── apps/
│   ├── api/                             # Cloudflare Worker (Repository -> Service -> API)
│   │   ├── migrations/
│   │   │   ├── 0001_init.sql
│   │   │   ├── 0002_favors.sql
│   │   │   ├── 0003_users_and_partners.sql
│   │   │   └── 0004_drop_items.sql
│   │   ├── src/
│   │   │   ├── errors/app-error.ts      # Typed domain/HTTP errors
│   │   │   ├── middleware/
│   │   │   │   ├── auth.middleware.ts       # HttpOnly cookie + Bearer JWT auth & CSRF guard
│   │   │   │   └── rate-limit.middleware.ts # Global Cloudflare RateLimit guard
│   │   │   ├── repositories/            # D1 SQLite persistence layer
│   │   │   │   ├── favor.repository.ts
│   │   │   │   ├── health.repository.ts
│   │   │   │   ├── partner.repository.ts
│   │   │   │   └── user.repository.ts
│   │   │   ├── services/                # Business logic & validation rules
│   │   │   │   ├── auth.service.ts
│   │   │   │   ├── favor.service.ts
│   │   │   │   ├── health.service.ts
│   │   │   │   └── partner.service.ts
│   │   │   ├── routes/                  # Hono HTTP handlers & Zod request validation
│   │   │   │   ├── auth.routes.ts
│   │   │   │   ├── favor.routes.ts
│   │   │   │   ├── health.routes.ts
│   │   │   │   ├── partner.routes.ts
│   │   │   │   └── validate.ts
│   │   │   ├── types/
│   │   │   │   ├── auth.ts
│   │   │   │   ├── cloudflare.ts
│   │   │   │   ├── env.ts
│   │   │   │   ├── favor.ts
│   │   │   │   ├── health.ts
│   │   │   │   └── partner.ts
│   │   │   ├── utils/                   # crypto.ts, origin.ts, session-cookie.ts
│   │   │   └── index.ts                 # App composition, CORS, error handler, AppType
│   │   └── wrangler.jsonc
│   └── web/                             # Cloudflare Pages + React + Vite
│       ├── public/_redirects
│       ├── src/
│       │   ├── components/
│       │   │   ├── auth/                # AuthScreen
│       │   │   ├── favors/              # FavorForm, FavorList, FavorCard
│       │   │   ├── layout/              # Header, TabNav
│       │   │   ├── partners/            # InviteBanner, InviteGenerator, PartnerList
│       │   │   └── ui/                  # Card, Alert, HealthBadge, PixelIcon
│       │   ├── hooks/                   # useAuth, useInviteLink, usePartners, useFavors, useHealth
│       │   ├── services/                # client.ts, auth.api.ts, partners.api.ts, favors.api.ts, health.api.ts
│       │   ├── styles/tokens.css
│       │   ├── App.tsx
│       │   └── main.tsx
│       ├── vite.config.ts
│       └── wrangler.jsonc
├── scripts/dev.mjs                      # One-command local dev bootstrapper
└── package.json
```

## Auth & Partner Invites API

- `POST /api/auth/register` — Register with `{ email, displayName, password }` (PBKDF2-SHA256 `100,000` iterations + `HttpOnly; SameSite=Lax` session cookie)
- `POST /api/auth/login` — Sign in with `{ email, password }` and set `HttpOnly` session cookie
- `POST /api/auth/logout` — Clear `HttpOnly` session cookie
- `GET /api/auth/me` — Current authenticated user (via `favory_session` `HttpOnly` cookie or `Authorization: Bearer <jwt>`)
- `POST /api/invites` — Create a 7-day single-use partner invite code (`?invite=<code>`)
- `GET /api/invites/:code` — Public invite preview (inviter display name & status)
- `POST /api/invites/:code/accept` — Accept invite and pair accounts (supports multiple paired partners)
- `GET /api/partners` — List paired partners and active pending invite links

## Protected Favors API (`/api/favors`)

Protected by `authMiddleware` (`Authorization: Bearer <jwt>`), designed for mobile clients exchanging favors between paired partners (`GET /api/favors`, `POST /api/favors`, `PATCH /api/favors/:id/status`):

- **Headers**:
  - `Authorization: Bearer <jwt>` (required; verified via `AUTH_JWKS_URI` or `JWT_SECRET`)
  - `Idempotency-Key: <uuid>` (optional; prevents duplicate favors on mobile network retries — identical retries return `200` with `Idempotency-Replayed: true`, conflicting payloads return `409`)
- **Rate Limiting (`ratelimits` in `apps/api/wrangler.jsonc`)**:
  - `API_RATE_LIMITER`: global middleware applied across all routes (`120 req / 60s`), running after `authMiddleware` on `/api/favors/*` so authenticated requests key by `user:<id>` (avoiding mobile CGNAT collisions) and public routes fall back to `ip:<client-ip>`
  - Exceeded limits return `429 Too Many Requests` with `Retry-After` and `code: "RATE_LIMIT_EXCEEDED"`
- **JSON Body**:
  ```json
  {
    "partnerId": "user_2",
    "role": "request",
    "title": "Pick up coffee",
    "description": "Oat latte on the way back",
    "category": "errand",
    "dueAt": "2026-12-01T15:00:00Z"
  }
  ```
  - `role`: `"request"` (caller asks `partnerId`, default) or `"offer"` (caller offers a favor to `partnerId`)
  - `category`: `"general" | "errand" | "chore" | "ride" | "food" | "other"` (default `"general"`)
  - `dueAt`: optional RFC 3339 / ISO-8601 timestamp with timezone offset

## Local Development

Start the entire stack locally with **one command**:

```powershell
npm run dev
```

*(Or `npm start`.)* On startup, `scripts/dev.mjs` automatically:
1. Runs `npm install` if `node_modules` is missing
2. Creates `apps/api/.dev.vars` with a generated 256-bit `JWT_SECRET` if missing
3. Applies any pending local D1 SQLite migrations (`npm run db:migrate:local`)
4. Launches both the Worker API (`http://localhost:8787`) and React frontend (`http://localhost:5173`, proxying `/api/*` to `http://127.0.0.1:8787`)

## Production Deployment (Cloudflare)

### 1. Create the D1 Database, Set Secrets & Deploy the Worker (`apps/api`)

```bash
cd apps/api
npx wrangler login
npx wrangler d1 create favory-db
```

Copy the `database_id` returned by Wrangler into `apps/api/wrangler.jsonc`, set your auth secret (if using HS256 `JWT_SECRET`) or `AUTH_JWKS_URI` in `vars`, then apply migrations remotely and deploy:

```bash
npx wrangler secret put JWT_SECRET
npm run db:migrate:remote
npm run deploy:api
```

Note the deployed Worker URL (for example `https://favory-api.<your-subdomain>.workers.dev`).

### 2. Deploy the React Frontend to Cloudflare Pages (`apps/web`)

Set `VITE_API_URL` to your deployed Worker URL when building the Pages frontend (either via `.env.production` or Cloudflare Pages dashboard Environment Variables):

```powershell
$env:VITE_API_URL="https://favory-api.<your-subdomain>.workers.dev"
npm run deploy -w @favory/web
```

### 3. Configure CORS on the Worker

Update `CORS_ORIGIN` in `apps/api/wrangler.jsonc` to include your deployed Cloudflare Pages URL (comma-separated if supporting multiple domains or preview URLs, e.g. `https://favory-web.pages.dev,https://*.favory-web.pages.dev`), then redeploy the Worker:

```bash
npm run deploy:api
```
