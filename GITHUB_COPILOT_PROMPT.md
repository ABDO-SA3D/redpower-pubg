# برومبت جاهز للنسخ وإرساله إلى GitHub Copilot / GitHub AI

انسخ النص اللي بين العلامتين وابعته مباشرة لـ GitHub AI داخل الـ Repository بعد رفع ملفات مجلد `GitHub`:

---

```text
Hi! I just uploaded my full project "Red Power Egypt" — a PUBG Mobile (Global & KR) UC top-up e-commerce web application built with React 19, TypeScript, Vite 8, Tailwind CSS v4, Firebase Authentication (Google Sign-In), Cloud Firestore, and an optional Express/Node.js backend (`server.ts`).

### Current Project Structure & Architecture
1. **Frontend SPA (`src/`, `public/`, `index.html`, `vite.config.ts`)**:
   - Storefront for PUBG Global & KR UC packages, Royale Pass, Prime/Prime Plus, WOW, and KR offers.
   - 5-step checkout flow with receipt screenshot compression, customer WhatsApp phone capture, official vertical PNG receipt card generation with QR code (`src/utils/receiptCard.ts`), and guest order tracking (`/?track=RP-XXXX`).
   - Built-in Admin Operations Dashboard (`/rp-admin` or `#rp-admin`) with:
     - Verified Google Admin login (recognized automatically via verified email in `src/lib/firebase.ts` and enforced in `firestore.rules`).
     - FIFO priority orders cockpit, one-click completion + WhatsApp receipt card delivery, multi-step Prices/Packages editor, Customer Accounts manager, custom-rule Coupons, Reviews, Payment/WhatsApp settings, and a Live Web Studio (`AdminWebStudio.tsx` using a same-origin iframe preview).
2. **Cloud Database & Auth (`firebase-applet-config.json`, `firestore.rules`, `src/services/orderService.ts`)**:
   - Orders, public PII-free order tracking (`orderTracking`), coupons, reviews, and store settings are powered directly by Cloud Firestore from the frontend.
3. **Optional Node.js / Express Backend (`server.ts`, `server/midasbuyLookup.ts`, `server/localStore.ts`)**:
   - Provides live PUBG Player ID -> Nickname lookup via `/api/pubg/lookup` (Midasbuy) and local fallback APIs.
   - Note: `.env` and `server/data/` are intentionally excluded for security (only `.env.example` is in the repo).

### What I Want to Do Next (GitHub Pages + Custom Domain)
1. **Deploy the Frontend to GitHub Pages** using the included `.github/workflows/deploy-pages.yml` workflow (`npm ci` -> `npm run build` -> upload `./dist` with `404.html` and `.nojekyll`).
2. **Connect my Custom Domain** (e.g., `redpower.store`) to GitHub Pages via DNS (A/CNAME records + `CNAME` file + Enforce HTTPS).
   - IMPORTANT: My asset paths use root-relative URLs (`/src/assets/...`, `/assets/...`). Once connected to my Custom Domain (or a `username.github.io` root repo), root-relative paths work natively. If I preview on a project subpath (`https://<user>.github.io/<repo>/`) BEFORE connecting the custom domain, please help me verify whether `base` or asset URLs need adjustment.
3. **Firebase Authorized Domains**: Remind me to add my GitHub Pages domain and Custom Domain in Firebase Console -> Authentication -> Settings -> Authorized Domains so Google Sign-In works smoothly in production.
4. **Optional Backend (`server.ts`)**: Since GitHub Pages only hosts static files and cannot run Node.js/Express (`server.ts`), please guide me on how to keep the frontend working cleanly on GitHub Pages right now, and optionally deploy `server.ts` on a Node host (like Render or Railway) later if I want live `/api/pubg/lookup` player name lookup in production.

Please inspect the repository files, check `.github/workflows/deploy-pages.yml` and `vite.config.ts`, verify there are no build or GitHub Pages routing issues, and guide me step-by-step to publish on GitHub Pages and link my custom domain!
```
