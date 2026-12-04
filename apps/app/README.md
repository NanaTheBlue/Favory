# Favory Universal App (`@favory/app`)

Single React Native + Expo (SDK 58) client for **Android, iOS, and Web**, sharing typed Hono RPC (`@favory/api`) with the Cloudflare Workers backend.

- **Web (`Platform.OS === 'web'`)**: Uses `credentials: 'include'` (`HttpOnly` cookies, zero tokens in browser storage), desktop split-screen (`>= 900px`), and exports a static SPA (`dist/`) with Cloudflare Pages `_headers` and `_redirects`.
- **Android / iOS**: Uses `X-Auth-Transport: bearer` with JWTs encrypted in Android Keystore / iOS Keychain via `expo-secure-store`, pull-to-refresh, native share sheet, and deep-link/paste invite redemption.

## Quick Start (Android Phone + Web)

1. Install workspace dependencies from the repo root and align Expo SDK 58 packages:
   ```powershell
   npm install
   cd apps/app; npx expo install --fix; cd ../..
   ```
2. Create `apps/app/.env` from `.env.example`:
   ```env
   EXPO_PUBLIC_API_URL=https://favory-api.<your-subdomain>.workers.dev
   EXPO_PUBLIC_WEB_URL=https://favory-web.pages.dev
   ```
   *(For local Wrangler dev, use `http://127.0.0.1:8787` for Web or your PC's Wi-Fi LAN IP such as `http://192.168.1.50:8787` for a physical Android phone.)*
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
