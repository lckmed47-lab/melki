---
name: zenwing
description: "Zenwing (زينوينج) — the full playbook that took MELKI from a mockup image to a launched, free, trilingual (Arabic RTL / French / English) app: React + Vite PWA on a Supabase backend, admin panel, glass UI, Android APK built free on GitHub Actions, iPhone install from Safari, free hosting (GitHub Pages + surge.sh) and an interactive landing page. Use whenever the user wants to build, finish, polish, review, package or launch an app the same way — e.g. 'اصنع لي تطبيق', 'ابني تطبيق مثل ملكي', 'كمّل التطبيق للإطلاق', 'build me an app from this design', 'make it work on Android and iPhone for free', 'add an admin panel', 'publish it with a free domain', 'make a landing page for the app', or mentions zenwing / زينوينج — even if they only describe one phase."
---

# Zenwing — from idea to launched app (the MELKI method)

A phase-by-phase method, with the skills used at each phase, the defaults that worked, and the traps already paid for. The reference implementation is the MELKI repo: `C:\Users\HPG10\Documents\melki` (GitHub `lckmed47-lab/melki`, live at https://melki.surge.sh). When in doubt, open the matching file there and copy the pattern.

The user writes in Algerian Arabic / French; answer in their language, keep explanations beginner-friendly, and give click-by-click steps for anything they must do themselves (accounts, dashboards, terminal).

## When the user just says "zenwing" (or "زينوينج") with an idea, a spec or a mockup

Treat it as "run the whole method for this app". Do not wait to be asked for each phase.

1. **Read what they gave** (images, pasted spec, existing folder). Echo back in 3-5 lines: the app, its users, its two or three core flows.
2. **Ask once, in one message, only the decisions you cannot default** — normally: app name / project folder, new Supabase project or existing one, public repo (needed for free Pages) or not. Everything else uses the defaults below and is stated, not asked.
3. **Run phases 1 → 14 in order**, keeping a task list, committing after each phase, and deploying as soon as there is something to see. After phase 1 (prototype) show it and continue unless they object.
4. **Stop only for what is the user's to do** (creating accounts, passwords, dashboard settings, payments, store accounts) — give exact click-by-click steps, then continue with everything else.
5. **Finish with** the live links (landing, app, APK), what was verified, what is not, and the launch checklist items still on their side.

If they name only one phase ("zenwing: add an admin panel", "zenwing: make the APK"), run just that phase with its skills and traps.

## Phases at a glance

| # | Phase | Skills to load | Done when |
|---|---|---|---|
| 0 | Understand & decide | `superpowers:brainstorming` (only if the user asks for a plan/design talk) | stack, free services, folder and repo chosen |
| 1 | Clickable prototype | Artifact `quickstart` (artifact-design guidance) | user approves the look in one HTML page |
| 2 | Real backend (Supabase) | `supabase`, `supabase-postgres-best-practices` | schema + RLS + triggers + storage + seed, tested with SQL blocks |
| 3 | Real app (React + Vite) | `frontend-design:frontend-design` (optional) | every screen wired to Supabase, builds clean |
| 4 | GitHub + hosting | — | repo pushed, Pages (or surge) serving the build |
| 5 | Admin panel | — | review queue, identities, listings, users, reference data, reports |
| 6 | Quality pass | agents `ecc:database-reviewer`, `ecc:security-reviewer`, `ecc:react-reviewer` + `supabase-postgres-best-practices` | confirmed findings fixed, advisors clean except intentional RPCs |
| 7 | Design pass | `ui-ux-pro-max` (+ `design`, `ui-styling` if useful) | touch ≥44px, text ≥12px, skeletons, inline errors, RTL checked |
| 8 | Plan for v2 | `superpowers:writing-plans`, `find-skills` | spec + plan in `docs/superpowers/` |
| 9 | Glass + motion + photos | `ui-ux-pro-max` (glassmorphism), found skill `glassmorphism` (reference) | glass chrome, faux-glass lists, floating/sheen motion, free-licence photos |
| 10 | Android APK | found skill `capacitor-best-practices` (reference) | GitHub Release with `melki.apk` |
| 11 | iPhone | — | Safari "Add to Home Screen" works, install guide shown |
| 12 | Free domain | — | `<name>.surge.sh` live |
| 13 | Landing page | `find-skills` → `top-design` + `landing-page-conversion-audit` (reference), `ui-ux-pro-max` landing domain | `/` landing, `/app/` app, live demo, both downloads |
| 14 | Launch checklist | — | user-side settings done, admin account set |

Third-party skills found with `find-skills` were **read as references, not installed**, after checking stars/licence (`gh api repos/<owner>/<repo>`). Only install when the user asks.

## Phase notes (what to actually do)

**0 — Decide.** Default stack: React 18 + Vite 5 (JS), react-router `HashRouter` (works on any static host and inside Capacitor), Supabase (Auth, Postgres+RLS, Storage, Realtime), Leaflet + OpenStreetMap, Vitest. Default free services: GitHub Pages + surge.sh, Supabase free, GitHub Actions. Ask only what changes the build (hosting choice, new vs existing Supabase project, repo visibility, folder). Private repo + free GitHub plan = no Pages → make it public or use another host.

**1 — Prototype.** One self-contained HTML artifact from the user's mockup/spec, trilingual with RTL from day one, brand colours as tokens. It becomes the CSS/visual base of the real app.

**2 — Backend.** Write numbered migrations in `supabase/migrations/` and apply each with the Supabase MCP `apply_migration` (keep the file and the applied SQL identical). Patterns in `references/supabase-patterns.md`: profiles + `handle_new_user` trigger, `is_admin()`, owner guard triggers, `is_trusted()`, status/notification triggers, price-estimate RPC, private buckets per user folder, column-level grants for private fields, SQL test blocks that always roll back. Seed demo rows with `is_demo = true` so the app is never empty and can be wiped in one click.

**3 — App.** Structure: `src/lib` (supabase client, i18n dicts fr/en/ar, geo data, query helpers, format), `src/components` (Icon, Media, UI), `src/pages/*`, `src/state.jsx` (session, profile, lang, favorites, toasts). Publishable key in the client is fine; security lives in RLS.

**4 — Ship.** `gh repo create … --source . --push`, Pages via `build_type=workflow` + `.github/workflows/deploy.yml`. Set a repo-local git identity with the GitHub noreply email. Never commit `.claude/`, keystores, `.env.local`.

**5 — Admin.** Separate wide layout (sidebar + tables) at `#/admin/*`, guarded by `role = 'admin'`. Tabs: overview (one `admin_stats()` RPC), review queue (docs + ID via signed URLs, approve with/without badge, reject with reason), identities, listings table, users/roles, reference prices, reports. Promote the owner's account with SQL after they sign up (never create accounts or passwords for the user).

**6 — Reviews.** Run the three reviewer agents in parallel (background) with precise prompts, plus Supabase advisors (`get_advisors` security + performance). Fix only verified findings; re-run the SQL tests afterwards.

**7 — Design pass.** `ui-ux-pro-max` searches: `--design-system`, then `--domain ux` for touch targets, loading, nav, forms. Verify with a JS probe in the browser pane at 375px in each language: no element < 40px, `scrollWidth <= innerWidth` (screenshots of RTL at DPR 2 can look cropped — trust the DOM geometry).

**8–9 — v2.** Spec + plan docs, then execute task by task with frequent commits. Glass rules: real `backdrop-filter` only on chrome/overlays; faux glass (alpha fill + bright rim + inset highlight) on repeated cards; text over photos on a dark glass panel; fallbacks for no-blur and `prefers-reduced-transparency`; all motion off under reduced motion. Photos: Wikimedia Commons API with a licence allow-list, convert to WebP with Pillow, ship in `public/demo/` with `CREDITS.md`.

**10–13 — Release.** See `references/mobile-and-release.md` for Capacitor, the APK workflow, iOS PWA, surge, the site layout (`/` landing, `/app/` app) and the landing page recipe.

**14 — Launch checklist.** Supabase Auth → URL Configuration: Site URL = app URL, Redirect URLs include `https://<domain>/**`; optionally turn off "Confirm email" for testing; make the owner admin; delete demo listings when real ones exist; stable APK signing key stored as repo secrets.

## Traps already paid for
Read `references/lessons.md` before starting — it lists every failure we hit (Supabase guard triggers silently reverting admin changes, ambiguous FK embeds, Windows `npm.ps1` policy, surge prompts in old PowerShell, `setup-android` CI failure, column grants breaking `select('*')`, etc.) and the fix for each.
