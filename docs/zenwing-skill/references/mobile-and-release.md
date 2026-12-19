# Mobile, hosting and launch (copy from MELKI)

## PWA (Android install + iPhone "Add to Home Screen")
- `index.html`: `viewport-fit=cover`, `theme-color`, `apple-touch-icon` (180 px PNG), `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style=black-translucent`, `apple-mobile-web-app-title`.
- `public/manifest.webmanifest`: `id`, `start_url` and `scope` = `./`, `display: standalone`, PNG icons 192/512 + a `maskable` 512 (logo in the inner ~60%).
- `public/sw.js`: network-first for navigation (fallback cached `index.html`), cache-first for `/assets/`, `/demo/`, `/icons/`; never touch cross-origin (Supabase, tiles, fonts). Register only in production and not inside Capacitor (`!window.Capacitor`).
- Standalone iPhone: `@media (display-mode: standalone){ .app{ border-top: env(safe-area-inset-top) solid <navy> } }`.
- iOS has no install prompt: show an in-app 3-step guide only when iOS Safari and not standalone, dismissible (`components/IosInstall.jsx`).
- Vite `base: './'` + `HashRouter` → the same build works at a domain root, a sub-path (`/app/`), GitHub Pages and Capacitor.

## Icons from one logo
Keep the brand mark as `public/logo.svg` (vector). `scripts/make-icons.sh` uses ImageMagick (`magick`) to render: web icons, maskable, apple-touch, favicon, Android mipmaps (+ adaptive foreground on transparent), Android splash PNGs. Re-run after any logo change.

## Android APK, free
- `npm i @capacitor/core@8 @capacitor/android@8 @capacitor/app@8` and `-D @capacitor/cli@8` (same version for all `@capacitor/*`). `capacitor.config.json`: `appId`, `appName`, `webDir: "dist"`, no `server.url` in release.
- `npx vite build && npx cap add android` (no Android SDK needed locally to generate). Commit `android/` (its `.gitignore` already excludes built web assets).
- Hardware back button: `@capacitor/app` `backButton` listener → `nav(-1)`, exit on home routes.
- `.github/workflows/android.yml` on tag `v*` / manual: checkout, Node 22, **Java 21 (temurin)**, cache `~/.android/debug.keystore`, `npm ci`, `npm run build`, `npx cap sync android`, `./gradlew assembleDebug` (or `assembleRelease` + `zipalign` + `apksigner` when `ANDROID_KEYSTORE_B64/PASSWORD/ALIAS` secrets exist), then `gh release create $TAG melki.apk --latest`. **Do not add `android-actions/setup-android`** — the Ubuntu runner already ships the SDK and that action failed.
- Stable download link for users: `https://github.com/<owner>/<repo>/releases/latest/download/<file>.apk`.
- A permanent signing key needs the user's OK (creating it and storing secrets was blocked by the permission classifier once): generate a PKCS12 with `openssl`, keep a private backup folder outside the repo, store base64 + password + alias with `gh secret set`. Until then the debug key is used and users may need to uninstall before updating.

### Updates without a new APK (do this from the first release)
- In `capacitor.config.json` set `"server": { "url": "https://<app>.surge.sh/app/", "errorPath": "offline.html" }` and ship `public/offline.html` (logo, "no internet", retry button that reloads the URL, auto-retry on the `online` event).
- The APK then opens the live site: every `npm run deploy:surge` reaches Android at once, like the iPhone PWA. Capacitor still injects its bridge (back button, App plugin) because the page is on the server.url host.
- A new APK (tag `v*`) is only needed for native changes: icon, name, plugins, permissions. Bump `versionCode`/`versionName` in `android/app/build.gradle` each time.
- Users who installed an APK from before this change must download it once more.

## Free hosting and domains
- GitHub Pages: repo must be public on the free plan; enable with `gh api -X POST repos/<o>/<r>/pages -f build_type=workflow`, deploy workflow with `actions/upload-pages-artifact` + `actions/deploy-pages`.
- surge.sh: free `<name>.surge.sh`. Check a name is free with `curl -o /dev/null -w '%{http_code}' https://<name>.surge.sh` (404 = free). The account is created by the user the first time they run the deploy command (email + password prompt). On Windows give them **`npm.cmd run deploy:surge`** in **cmd** or the VS Code terminal (old PowerShell blocks `npm.ps1` and doesn't accept surge's prompt). After that the login is stored and the agent can redeploy with `npx --yes surge@0.24.6 site <name>.surge.sh < /dev/null`.
- Other free subdomains (all need the user's account): `*.netlify.app`, `*.pages.dev`, `*.vercel.app`, or a GitHub organization for `<org>.github.io`.
- After any domain change: Supabase Auth → URL Configuration (Site URL = app URL, Redirect URLs `https://<domain>/**`).

## Site layout with a landing page
`scripts/build-site.mjs` assembles `site/`: `landing/*` at `/`, `dist` at `/app/`, shared `logo.svg`, `icon.svg`, `icons/`, `demo/` at the root. `npm run deploy:surge` = `vite build && node scripts/build-site.mjs && surge site <domain>`.

## Landing page recipe (`landing/`)
Pattern "App Store Style Landing" (ui-ux-pro-max) + craft rules from `top-design` + checks from `landing-page-conversion-audit`:
- Sticky navy-glass header with logo, section links, FR/EN/ع switch (RTL, fonts per script, language shared with the app via `localStorage`).
- Hero: one promise in huge display type, two CTAs (download + open in browser), trust numbers; 3D-tilting phone with floating glass cards.
- Features grid (6 glass cards, staggered).
- **Live demo**: real app in an `<iframe src="./app/?embed=1#/">` inside a phone frame, tabs switch its hash route. App skips onboarding when `?embed` is present.
- Animated counters band, download cards (Android APK + 3 steps, iPhone Safari + 3 steps), QR code to the site for desktop visitors, FAQ `<details>`, footer credits, sticky download bar after the hero.
- Platform detection: Android → primary CTA is the APK link; iOS → jump to iPhone steps; highlight "your" card.
- Motion only on transform/opacity, IntersectionObserver reveals (visible without JS), magnetic buttons only with `(hover: hover)`, everything off under reduced motion. Check `scrollWidth` in RTL (a `left:-999px` skip link overflowed).
