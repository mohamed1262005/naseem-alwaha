# نسيم الواحة — منصة إدارة الأملاك (build notes)

Live: https://mohamed1262005.github.io/naseem-alwaha/
Repo: https://github.com/mohamed1262005/naseem-alwaha (public, single-file build)
Supabase project ref: iuudxgzwuxsomfxzyfgm (org "Celia Store", region eu-central-1)
Admin user: admin@amlak.ae (password in Instinct vault "نسيم الواحة — حساب أدمن المنصة")

## How the build is deployed
1. `cd /workspace/amlak && npx vite build`  -> dist/index.html (single file, ~1MB)
2. GitHub web UI -> repo -> /upload/main -> upload dist/index.html -> Commit changes
   (Pages rebuilds in ~40-90s; check https://mohamed1262005.github.io/naseem-alwaha/)
GitHub PAT creation needs his authenticator code (sudo mode), so uploads go through the browser UI.

## Pending
- Upload manifest.webmanifest + icon-192.png + icon-512.png + icon-maskable-512.png + apple-touch-icon.png + sw.js
  to the repo root (PWA icon + offline). Files are in /workspace/amlak/public/.
- AI: functions ai_context/ai_analyze/ai_report exist in the DB (pg_net -> Gemini 2.5 Flash).
  Needs the Gemini key in Supabase Vault: `select vault.create_secret('<key>','gemini_api_key');`
- WhatsApp automatic sending: needs Meta Cloud API number + approved template; UI generates text + wa.me links today.
- Celia parity pass on button grouping (reference: celia-wholesale-platform-nbai.vercel.app, his repo celia-wholesale-platform).
- Capacitor: capacitor.config.ts is in place (appId ae.amlak.app); `npx cap add ios|android` after a build.

## DB files
db/schema.sql, db/seed.sql (demo data, settings.demo_mode = true)
Brand: settings.logo_url (Supabase storage bucket "brand"), brand_color #0B0B0B, accent_color #C9A227.

## Celia graft (started Dec 26, 14:19)
- GitHub token saved at /workspace/.secrets/gh_token (classic, repo scope, "naseem-alwaha build").
  Push works: https://x-access-token:<token>@github.com/mohamed1262005/naseem-alwaha.git
- Celia source cloned to /workspace/celia (27MB, Vite + React18 + TS + Tailwind + react-router v7 + react-query + Supabase + Capacitor + own i18n (src/lib/i18n.ts, 704 lines) + admin layout/sidebar + ui kit).
- Graft base copied to /workspace/naseem (src, configs). npm install is slow here; re-run `npm install --prefer-offline` until it completes.
- Plan: keep Celia's shell (Navbar, Footer, AdminLayout, AdminSidebar, ui/*, LanguageSwitcher, Toast, Modal, KpiCard) and swap:
  catalogApi/useData -> property hooks (buildings, units, rooms, tenants, invoices, payments, expenses, work_orders, settings, ai_analyze)
  customer pages: HomePage/ProductsPage/ProductDetail/Cart/Orders -> listings home, units, unit detail + WhatsApp enquiry, my-rent/invoices
  admin pages: Dashboard/Orders/Customers/Categories/Inventory/Pricing -> dashboard, invoices+payments, tenants, buildings, maintenance, insights (AI), messages, settings
  tailwind palette: primary navy #101C28, accent champagne #C6A664, surfaces ivory #F7F5F0, darkMode class
  i18n: keep AR/EN switch; currency written "درهم" / "dirhams".

## Graft decision (14:27)
Full `npm install` of Celia's deps (firebase, capacitor, sharp, qr) is too slow in this box.
Instead: /workspace/amlak is the graft target. It already has working node_modules
(react 18, react-router 6, recharts, supabase-js, lucide) and now tailwindcss 3.4 +
autoprefixer + @fontsource-variable/cairo (installed 14:26).
- tailwind.config.js: palette primary(navy 900 #101C28), accent(champagne 500 #C6A664),
  surface(ivory 200 #F7F5F0), darkMode:'class', preflight disabled so the current CSS keeps working.
- src/tw.css holds the @tailwind directives, imported before styles.css in main.tsx.
- Build still OK (1.0 MB single file, 37s).
Next: copy Celia's src/components/ui/*, src/components/admin/{AdminLayout,AdminSidebar}.tsx,
Navbar/Footer, src/lib/i18n.ts into amlak, convert pages to property domain, wire to existing data.
