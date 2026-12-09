# MELKI v2 — design

## Intent
Turn MELKI (React + Vite PWA, Supabase backend, live on GitHub Pages) into a finished app that installs on Android, runs entirely on free services, uses a pure glassmorphism interface, shows real property photos, and has no known broken parts. The user has not said whether this is a real launch or a showcase; this design assumes **real users on free tiers** (reliability and data safety matter) — the stricter case.

## Goals
1. Android app: an installable PWA **and** a downloadable APK built for free.
2. Everything free: hosting, domain (subdomain), database, email, builds.
3. Pure glass UI across every screen, readable in Arabic (RTL), French and English.
4. Real photos from the internet (free-licence) on demo listings and the home banner.
5. Fix everything known broken (list below) and close the gaps that make the app feel unfinished.

## Non-goals
- App Store / Google Play publication, paid domain, VPS, paid Supabase.
- iOS native build (iOS users install the PWA from Safari).
- Payments, agencies/multi-user accounts, native push via FCM.

## Anti-goals (failure even if it "works")
- Glass that makes text unreadable (contrast below 4.5:1), or that drops below 30 fps on a mid-range Android phone.
- The free database silently pausing so the app breaks after a quiet week.
- Uploading photos straight from a phone camera and failing on size.
- Using images whose licence forbids reuse.

## Constraints
- Brand colours stay: navy `#0f1f45`, beige `#e8d4b4`, white, gold `#c9a46a`.
- Glass tokens (UI UX Pro Max, style `glassmorphism`, rtl_level full): blur 10–20px, translucent white 10–30% (dark tint for text panels), 1px border `rgba(255,255,255,.2)`, layered depth, **text contrast ≥ 4.5:1**, visible focus, reduced-motion, plus a `prefers-reduced-transparency` / no-`backdrop-filter` fallback to solid surfaces.
- Touch targets ≥ 44px; minimum text 12px; no emoji icons.
- Supabase free tier: 500 MB DB, 1 GB storage, project pauses after 7 days idle, built-in email limited to a few per hour.
- GitHub free: Pages, Actions minutes for public repos, Releases for APK hosting.

## Known broken / missing (must fix)
1. Email confirmation and password-reset links go to `localhost` (Supabase Site URL unset) — user-side dashboard step plus in-app reset flow.
2. Only 6 wilayas — need all 58 with communes (Arabic + Latin names).
3. No "forgot password" page.
4. Phone photos can exceed the 5 MB bucket limit — compress client-side before upload.
5. Nearby services (Overpass) unreliable — cache results, show a clear fallback.
6. Demo listings have no photos.
7. No PNG icons / service worker → weak Android install.
8. Free Supabase project pauses after 7 idle days.

## Gaps to close
Phone + WhatsApp contact (owner may hide it), edit profile, delete account, report a listing (admin tab), error boundary so one crash never white-screens the app.

## Approaches considered
| Approach | Trade-off | Verdict |
|---|---|---|
| **A. Capacitor wrapper + GitHub Actions APK + PWA** | Real APK (file picker, back button, splash) built free in CI; same code as web | **Chosen** |
| B. Trusted Web Activity (Bubblewrap) | Thin APK but requires Digital Asset Links on the domain root, awkward on a `github.io/melki` sub-path | Rejected |
| C. PWA only | Zero build work but no APK to hand out | Kept as the iOS path only |

Free domain: a GitHub **organization** named `melki-dz` gives `https://melki-dz.github.io/` (clean root, free HTTPS). Creating the organization is the user's action; until then the app stays at `lckmed47-lab.github.io/melki`. Paid TLDs and expiring "free domain" registrars were rejected.

Keep-alive: a scheduled GitHub Action calls the Supabase REST API every 3 days so the project never reaches 7 idle days.

Email: Supabase custom SMTP with a Gmail app password (free, 500/day) — configured by the user in the dashboard; until then "Confirm email" off.

Photos: free-licence photos (Pexels/Unsplash licence: free commercial use, no attribution required — credited anyway on the About screen), resized to WebP and shipped as static files with the site (`public/demo/`), so they cost no Supabase storage.

## Decided by the builder (my calls)
- Commune data from the open dataset `othmanus/algeria-cities` (JSON), trimmed into `src/lib/algeria.json`; wilaya centre coordinates added by hand.
- Image compression in the browser via canvas → WebP, longest side 1600px, quality 0.8.
- Unit tests with Vitest for pure logic; database rules tested with SQL test blocks (rolled back) in `supabase/tests/`.
