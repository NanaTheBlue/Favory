# PartnerQuest Universal App (`@favory/app`)

Single React Native + Expo (SDK 58) + Expo Router client for **Android, iOS, and Web**, sharing typed Hono RPC (`@favory/api`) with the Cloudflare Workers backend.

- **Routing & State**: File-based routes under `src/app/` (`/`, `/new`, `/partners`, `/settings`, `/login`, `/onboarding`, `/invite/[code]`) backed by React Context (`AuthContext`, `ThemeContext`, `WorkspaceContext`), a 90-day activity heatmap, and a `/settings` page for accent themes (`ROSE`, `AMBER`, `MINT`, `ICE`) and display-name updates.
- **Web (`Platform.OS === 'web'`)**: Uses `credentials: 'include'` (`HttpOnly` cookies, zero tokens in browser storage), a persistent desktop sidebar (`>= 900px`) with a desktop-only live status pill, a slide-out drawer on mobile, and exports a static SPA (`dist/`) with Cloudflare Pages `_headers` and `_redirects`.
- **Android / iOS**: Uses `X-Auth-Transport: bearer` with JWTs encrypted in Android Keystore / iOS Keychain via `expo-secure-store`, pull-to-refresh, native share sheet, and deep-link/paste invite redemption.

## Quick Start (Android Phone + Web)

1. Install workspace dependencies from the repo root:
   ```powershell
   npm install
   ```
   *(When adding or updating app dependencies, install from the repo root with `npm install -w @favory/app <package>` so the root `package-lock.json` stays in sync for CI.)*
2. Create `apps/app/.env` from `.env.example`:
   ```env
   EXPO_PUBLIC_API_URL=https://api.partnerquest.app
   EXPO_PUBLIC_WEB_URL=https://partnerquest.app
   ```
   *(For local Wrangler dev, use `http://localhost:8787` for Web or your PC's Wi-Fi LAN IP such as `http://192.168.1.50:8787` for a physical Android phone.)*
3. Launch the API + Universal Expo app from the repo root:
   ```powershell
   npm run dev
   ```
   Or launch just the Expo client:
   ```powershell
   npm run dev:app
   ```
   - **Android phone**: Scan the QR code in **Expo Go** (Google Play).
   - **Browser (Web)**: Press `w` (or run `npm run dev:web`).
4. **Export static Web build for Cloudflare Pages**:
   ```powershell
   npm run build -w @favory/app
   ```
   Outputs the static bundle + `public/_headers` + `public/_redirects` into `apps/app/dist/`.

## Android APK Builds (GitHub Actions)

`.github/workflows/android-apk.yml` builds an installable Android APK on:
- Pushes to `main` touching `apps/app/**` (or root lockfile/workflow) — updates a rolling `android-latest` pre-release on the GitHub Releases page
- Version tags (`v*`) — creates/updates a full GitHub Release with the APK attached
- Manual runs via **Actions → Build Android APK → Run workflow**

The workflow reads `EXPO_PUBLIC_API_URL` (defaulting to `https://api.partnerquest.app`) from GitHub Actions Variables and uploads a direct `.apk` artifact (no zip extraction needed).

By default, builds use Expo's debug signing key (ready for personal sideloading). To sign with your own private release keystore, generate one locally and add all four **GitHub Repository Secrets**:
- `ANDROID_KEYSTORE_BASE64` — base64-encoded `.jks`/`.keystore` file (`[Convert]::ToBase64String([IO.File]::ReadAllBytes("favory-release.jks"))`)
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

## Android Push Notifications (Free Firebase FCM, Zero Files in Git)

Push notifications work with **Firebase Cloud Messaging** on the $0 Spark plan without committing any Firebase keys or JSON files to the repo:

1. Create a free Firebase project at [console.firebase.google.com](https://console.firebase.google.com), add an **Android app** with package name `com.favory.app`, and download `google-services.json`.
2. Add it as a **GitHub Repository Secret** named `ANDROID_GOOGLE_SERVICES_JSON_BASE64`:
   ```powershell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("path\to\google-services.json"))
   ```
3. In Firebase Console → **Project settings → Service accounts → Generate new private key**, download the service account JSON and set it as a **Cloudflare Worker Secret** (never committed):
   ```powershell
   Get-Content -Raw "path\to\firebase-adminsdk.json" | npx wrangler secret put FIREBASE_SERVICE_ACCOUNT_JSON --cwd apps/api
   ```
4. Push or run the **Build Android APK** workflow — `apps/app/app.config.js` automatically picks up the decoded `google-services.json` during CI prebuild, and the Cloudflare Worker sends pushes for new favors, status updates, and accepted invites.
