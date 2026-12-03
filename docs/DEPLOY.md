# DEPLOY.md — Hosting & Persistence Deployment Guide

To guarantee that players never lose progress across sessions or browser restarts, deploy **Cluck Rush: Chick Escape** on a **single stable HTTPS origin** (local browser storage is strictly scoped per origin: scheme + host + port).

## 1. Local Development Origin Safety
- `vite.config.js` pins `server.host = 'localhost'`, `server.port = 5173`, `strictPort = true`.
- Always open `http://localhost:5173` (do not mix `127.0.0.1` and `localhost`, which have separate `localStorage`/`IndexedDB` buckets).

## 2. Recommended Static Hosts (Zero-Cost HTTPS)
Build output lives in `dist/` (`npm run build`).

### Cloudflare Pages (Recommended)
1. Connect repository -> Build command: `npm run build` -> Output directory: `dist`.
2. Add `_headers` in `public/` (or via Cloudflare dashboard) for immutable asset caching:
   - `/assets/*`: `Cache-Control: public, max-age=31536000, immutable`
   - `/sw.js` and `/index.html`: `Cache-Control: no-cache`

### Netlify / Vercel / GitHub Pages
- **Netlify:** `npm run build`, publish dir `dist`.
- **Vercel:** Framework Preset `Vite`, Output `dist`.
- **GitHub Pages:** Use `.github/workflows/ci.yml` (V3-G) to build `dist/` and publish via `actions/deploy-pages`.

## 3. PWA & Service Worker Update Strategy
- Installing the game as a PWA (`Add to Home Screen`) exempts local storage from Safari's 7-day non-interactive eviction.
- `public/sw.js` uses a cache-first app shell strategy and cleans up old cache versions on `activate`.
- Never force-reload mid-run; the update banner lets the player safely reload from the Main Menu.
