# PartnerQuest

Live at **[partnerquest.app](https://partnerquest.app)** — full-stack TypeScript monorepo for a 2-player co-op favors & quests app:
- **API (`apps/api`)**: [Hono](https://hono.dev/) on **Cloudflare Workers** + **Cloudflare D1 (SQLite)** using a **Repository → Service → API** layered architecture
- **Universal App (`apps/app`)**: **React Native + Expo (SDK 58) + Expo Router** running on **Android, iOS, and Web (Cloudflare Pages)** from a single UI codebase with typed Hono RPC (`hc<AppType>`)

## Architecture

```text
├── apps/
│   ├── api/                             # Cloudflare Worker (Repository -> Service -> API)
│   │   ├── migrations/
│   │   │   ├── 0001_init.sql
│   │   │   ├── 0002_favors.sql
│   │   │   ├── 0003_users_and_partners.sql
│   │   │   ├── 0004_drop_items.sql
│   │   │   ├── 0005_security_hardening.sql
│   │   │   ├── 0006_push_tokens.sql
│   │   │   ├── 0007_onboarding.sql
│   │   │   ├── 0008_status_note.sql
│   │   │   └── 0009_password_resets.sql
│   │   ├── src/
│   │   │   ├── errors/app-error.ts      # Typed domain/HTTP errors
│   │   │   ├── middleware/
│   │   │   │   ├── auth.middleware.ts       # HttpOnly cookie + Bearer JWT auth, token_version & CSRF guard
│   │   │   │   └── rate-limit.middleware.ts # Pre-auth IP, post-auth user & strict auth Cloudflare RateLimit guards
│   │   │   ├── repositories/            # D1 SQLite persistence layer
│   │   │   ├── services/                # Business logic & validation rules
│   │   │   ├── routes/                  # Hono HTTP handlers & Zod request validation
│   │   │   ├── types/
│   │   │   ├── utils/                   # crypto.ts, origin.ts, session-cookie.ts
│   │   │   └── index.ts                 # App composition, CORS, secureHeaders, centralized auth guards, AppType
│   │   └── wrangler.jsonc
│   └── app/                             # Universal Expo Router App (Android + iOS + Cloudflare Pages Web)
│       ├── public/
│       │   ├── _headers                 # Anti-clickjacking & CSP headers for Cloudflare Pages
│       │   └── _redirects               # SPA fallback for Cloudflare Pages
│       ├── src/
│       │   ├── app/                     # Expo Router screens (_layout, (auth)/login, reset-password, onboarding, (app)/{index,new,partners,settings}, invite/[code], +not-found)
│       │   ├── components/              # AppShell, HeaderBar, AuthView, DisplayNameOnboarding, Panel, QuestBoard, RecentActivity, FavorTicket, FavorComposer, PartnersView, SettingsView, InviteAlert, LiveStatusOverlay
│       │   ├── context/                 # AuthContext, ThemeContext, WorkspaceContext
│       │   ├── hooks/                   # useInviteLink, usePushNotifications
│       │   ├── services/                # api.ts, queries.ts, token-storage.ts
│       │   └── theme/palette.ts         # Dark obsidian theme with 4 accent presets (ROSE, AMBER, MINT, ICE)
│       ├── app.config.js                # Attaches optional google-services.json if present (kept out of git)
│       ├── app.json
│       ├── metro.config.js
│       └── wrangler.jsonc
├── scripts/dev.mjs                      # One-command local dev bootstrapper
└── package.json
```

## Auth & Partner Invites API

- `POST /api/auth/register` — Register with `{ email, password }` (optional `displayName`; PBKDF2-SHA256 `100,000` iterations; sets `HttpOnly` cookie on web, or returns `{ user, token }` when native clients send `X-Auth-Transport: bearer` without an `Origin` header)
- `POST /api/auth/login` — Sign in with `{ email, password }` (constant-time dummy hash on unknown emails; per-IP and per-email rate limited)
- `POST /api/auth/forgot-password` — Request a 30-minute single-use password reset link via Resend (`RESEND_API_KEY`; SHA-256 hashed in D1, constant `200` response to prevent email enumeration)
- `POST /api/auth/reset-password` — Reset password with `{ token, password }`, atomically claiming the token, incrementing `users.token_version`, and clearing FCM push tokens
- `POST /api/auth/logout` — Revokes active JWTs server-side by incrementing `users.token_version`, removes stored FCM push tokens for the user, and clears the browser cookie
- `GET /api/auth/me` / `PATCH /api/auth/me` — Fetch current authenticated user or update `displayName` (completes post-signup onboarding)
- `POST /api/invites` — Create a 7-day single-use partner invite code (`/invite/<code>` and `/?invite=<code>`, atomically capped at 3 active invites)
- `DELETE /api/invites/:id` — Revoke an unaccepted active invite link immediately
- `GET /api/invites/:code` — Public invite preview (inviter display name & status)
- `POST /api/invites/:code/accept` — Accept invite and pair accounts (supports multiple paired partners; rejects replayed invites after unpairing with `409 INVITE_ALREADY_USED`)
- `GET /api/partners` — List paired partners (with masked emails), active pending invite links, and `maxActiveInvites`
- `DELETE /api/partners/:partnerId` — Mutually unpair a partner and cancel any open favors between you
- `POST /api/push-tokens` / `DELETE /api/push-tokens` — Register or remove a native Android FCM device token for push notifications

## Protected Favors API (`/api/favors`)

Protected by `authMiddleware` (`HttpOnly` cookie or `Authorization: Bearer <jwt>`) for exchanging favors between paired partners (`GET /api/favors`, `POST /api/favors`, `PATCH /api/favors/:id/status`):

- **Headers**:
  - `Authorization: Bearer <jwt>` (native clients) or `favory_session` `HttpOnly` cookie (web)
  - `Idempotency-Key: <uuid>` (optional; prevents duplicate favors on mobile network retries — identical retries return `200` with `Idempotency-Replayed: true`, conflicting payloads return `409`)
- **Rate Limiting (`ratelimits` in `apps/api/wrangler.jsonc`)**:
  - `API_RATE_LIMITER`: two-stage rate limiting (`120 req / 60s`) — `ipRateLimitMiddleware` runs pre-auth keyed by `ip:<cf-connecting-ip>`, and `userRateLimitMiddleware` runs post-auth keyed by `user:<id>`
  - `AUTH_RATE_LIMITER`: strict auth limiter (`10 req / 60s`) keyed by both IP and normalized email on `/api/auth/login` and `/api/auth/register`

## Local Development

Start both the Cloudflare Worker API and the Universal Expo app with **one command**:

```powershell
npm run dev
```

*(Or `npm start`.)* On startup, `scripts/dev.mjs` automatically:
1. Runs `npm install` if `node_modules` is missing
2. Creates `apps/api/.dev.vars` with a generated 256-bit `JWT_SECRET` if missing
3. Applies any pending local D1 SQLite migrations (`npm run db:migrate:local`)
4. Launches both the Worker API (`http://localhost:8787`) and Universal Expo server (`http://localhost:8081` for web via `w`, plus QR code for **Expo Go** on Android/iOS)

See [`apps/app/README.md`](apps/app/README.md) for configuring `apps/app/.env` on a physical Android phone.

## Automatic Deployment (GitHub Actions + Cloudflare)

Three GitHub Actions workflows automate verification, deploys, and Android APK builds (running on Node 26 LTS):
- **[`.github/workflows/ci.yml`](.github/workflows/ci.yml)**: Runs `npm ci`, `npm audit --omit=dev --audit-level=high`, `npm run typecheck`, and `npm run build` on every Pull Request to `main`.
- **[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)**: On every push to `main` (or manual **Run workflow**), typechecks `@favory/api` and `@favory/app`, exports the Expo web bundle (`apps/app/dist`), applies remote D1 migrations, deploys `favory-api` to Cloudflare Workers, and deploys `favory-web` to Cloudflare Pages.
- **[`.github/workflows/android-apk.yml`](.github/workflows/android-apk.yml)**: Builds an installable Android APK (`expo prebuild` + Gradle `assembleRelease`) on `main` pushes touching `apps/app/**` (updating a rolling `android-latest` pre-release), `v*` tags (attached to GitHub Releases), and manual runs — with optional release keystore and Firebase FCM secrets (see [`apps/app/README.md`](apps/app/README.md)).

### One-Time Cloudflare & GitHub Setup

1. **Create your Cloudflare D1 database, Pages project, and Worker JWT secret:**
   ```powershell
   cd apps/api
   npx wrangler login
   npx wrangler d1 create favory-db
   npx wrangler secret put JWT_SECRET
   npx wrangler pages project create favory-web --production-branch=main
   ```

2. **Add GitHub Repository Secrets & Variables** (*Repo Settings → Secrets and variables → Actions*):
   - **Secrets**:
     - `CLOUDFLARE_API_TOKEN` — token with Workers Scripts Edit, D1 Edit, Cloudflare Pages Edit, Account Settings Read
     - `CLOUDFLARE_ACCOUNT_ID` — your Cloudflare Account ID
     - `D1_DATABASE_ID` — UUID returned by `npx wrangler d1 create favory-db`
   - **Variables**:
     - `EXPO_PUBLIC_API_URL` *(optional; defaults to `https://api.partnerquest.app`)*
     - `EXPO_PUBLIC_WEB_URL` *(optional; defaults to `https://partnerquest.app`)*

3. **Custom Domains (recommended for first-party cookies across Safari/Firefox/Chrome):**
   - Attach `partnerquest.app` (and `www.partnerquest.app`) to your `favory-web` Cloudflare Pages project.
   - Attach `api.partnerquest.app` as a Custom Domain on your `favory-api` Cloudflare Worker.

4. **Push to `main`**: GitHub Actions will automatically migrate D1 and deploy both `favory-api` and `favory-web`.
