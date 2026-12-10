# LifePatch

**LifePatch** is a 100% free, zero-login, mobile-first Progressive Web App (PWA) built for Gen-Z and Gen-Alpha. It handles everyday DIY home repairs, hostel/budget cooking, and brutally honest **"Anti-Yes-Man"** AI guidance—with **zero auth, zero subscriptions, and zero heavy spinners**.

## Core Features

- **Zero Login, Zero Paywall:** Preferences (kitchen equipment setup, saved patches) live purely in browser `localStorage`.
- **0ms Instant Offline Library:** 12 home repairs + 12 hostel/budget recipes bundled locally (`src/data/offlinePatches.js`) and cached via `vite-plugin-pwa`.
- **Anti-Yes-Man AI (`/api/patch.js`):** Refuses dangerous or impossible requests (drying wet electronics with a hairdryer, poking a plugged-in toaster, mixing bleach & ammonia, "40g protein in ₹20") with an immediate red `STOP` verdict.
- **Mobile Camera + Compression:** `CameraInput.jsx` captures directly from rear camera (`capture="environment"`) or gallery and compresses to max 800px JPEG via HTML5 `<canvas>` before sending to `/api/patch`.
- **Hands-Free Step Player:** Built-in per-step countdown timers + Web Speech API voice navigation (`"Next"`, `"Back"`, `"Repeat"`, `"Start Timer"`).

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. (Optional) Copy environment template if testing live AI locally with Vercel CLI:
   ```bash
   cp .env.example .env.local
   ```
   > Even with **no API keys**, `/api/patch.js` falls back cleanly to the built-in Anti-Yes-Man safety guard + demo mode, and all 24 offline Fix & Cook patches work instantly.
3. Run the Vite dev server:
   ```bash
   npm run dev
   ```
   Or run with Vercel CLI to execute `/api/patch.js` locally alongside Vite:
   ```bash
   npx vercel dev
   ```

## Push to GitHub

```bash
git init
git add .
git commit -m "feat: initial LifePatch PWA"
git branch -M main
git remote add origin https://github.com/<your-username>/lifepatch.git
git push -u origin main
```

## Deploy to Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and import your `lifepatch` GitHub repository.
2. Vercel auto-detects **Vite** (`npm run build` -> `dist`) and configures `/api/patch.js` as a Serverless Function. `vercel.json` handles SPA routing without overriding `/api/*`.
3. (Optional) Under **Project Settings → Environment Variables**, add one or more keys:
   - `GEMINI_API_KEY` (Primary — supports text + camera photo analysis)
   - `GROQ_API_KEY` (Secondary fallback)
   - `NVIDIA_NIM_API_KEY` (Tertiary fallback)
4. Click **Deploy**. Open the deployed URL on Android Chrome or iOS Safari and tap **Add to Home Screen** to install as a standalone PWA.
