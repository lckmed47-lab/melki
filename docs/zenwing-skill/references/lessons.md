# Lessons — every trap hit while building MELKI, and the fix

## Supabase / Postgres
- **Admin changes silently reverted.** Guard triggers checked `is_admin()`; SQL-console/MCP sessions have no JWT so they were treated as normal users and the guard undid `role='admin'`. Fix: `is_trusted()` (see supabase-patterns.md) and use it in every guard.
- **`PGRST201` ambiguous embed.** `listings → profiles` had two paths (owner FK and favorites). Always name the FK: `owner:profiles!listings_owner_id_fkey(...)`.
- **Column grants break `select('*')`.** After hiding `id_doc_path`/`phone`, every `from('profiles').select('*')` failed. Use an exported `PROFILE_COLS` string and RPCs for private fields.
- **One bad saved search blocked all approvals.** Casting user JSON inside a trigger raised and rolled back the admin's update. Validate on write (`check` constraint) and make the matcher return false on error.
- **Owner edits kept the Verified badge.** Re-review when key facts, documents or photos change; keep price/description free.
- **Visits could be rewritten after acceptance.** Freeze day/slot/note and allow only specific status transitions per role.
- **Conversations/visits on unpublished listings** leaked existence. Look up the listing with `status in ('available','rented','sold')` inside the definer trigger.
- Advisors: wrap `auth.uid()` in `(select …)`, index every FK, merge permissive policies, revoke EXECUTE on trigger functions. Intentional public RPCs (price estimate, views, is_admin) stay flagged — say so.
- Free project pauses after 7 idle days → `keepalive.yml` scheduled GitHub Action reading one row every 3 days.
- Built-in Supabase email sends very few messages per hour and confirmation links point to `localhost` until Site URL is set — tell the user early.

## React app
- Never call `navigate()` during render: return `<Navigate replace />`.
- Async effects need a `live` flag; merge history with realtime messages instead of replacing.
- Don't keep a spinner forever on a failed profile fetch: track `profileLoading` separately.
- Optimistic toggles roll back only the item that failed (functional `setState`).
- Inputs that accept decimals keep the raw string in state; parse only for maths.
- react-leaflet: build marker icons once (`useMemo`), recenter the picker map only when the region changes.
- Error boundary at the root so one crash is a "Try again" screen, not a white page.
- Vite dev server after installing new deps can serve "Outdated Optimize Dep" (504) and a blank page — restart with `--force`.
- Compress photos in the browser (canvas → WebP, max 1600 px) before upload; phone photos exceed bucket limits.
- Overpass (nearby amenities) is slow/unreliable: two mirrors, 5 s each, cache 7 days in localStorage, show a fallback message.

## Design / RTL
- Screenshots of RTL pages at device-pixel-ratio 2 in the browser pane looked cropped while the layout was fine — verify with DOM geometry (`getBoundingClientRect`, `scrollWidth`).
- `.glass-photo > img` rules also caught the logo image; scope with `:not(.logo)`.
- Absolute-positioned elements (toasts, gallery arrows) break when a generic rule adds `position:relative` for a sheen effect — exclude them.
- Arabic: Tajawal for body, Reem Kufi for titles/prices, Aref Ruqaa for brand lines; email/password/phone/number inputs `dir="ltr"`.
- Screen transitions: key a wrapper on the pathname; tabs fade, push slides from the reading direction, POP slides back.

## Windows / tooling
- PowerShell: `npm` blocked by execution policy → use `npm.cmd …` (don't change system policy).
- Old PowerShell console doesn't accept surge's email prompt → use **cmd** or the VS Code terminal.
- Python scripts must use Windows paths (`C:/Users/...`), not `/c/Users/...`.
- `bash read` from `<(cmd)` without a trailing newline returns non-zero under `set -e`.
- Folder locked by a server whose cwd is inside it → serve with `--directory` from the parent.
- Git: set repo-local `user.name`/`user.email` (GitHub noreply) before the first commit; never commit `.claude/`.
- `npm audit fix --omit=dev` removed dev dependencies → run `npm install` again.

## Permissions / safety
- Never create accounts or choose passwords for the user (Surge, GitHub org, Supabase dashboard): give exact steps and wait.
- Downloaded zips (e.g. from Facebook) are untrusted: extract into an empty folder, inspect, compare with what is installed, run nothing without OK.
- Third-party skills from `find-skills`: check stars/licence, read as reference; install only on request.
- Signing keys / repo secrets need explicit user approval.
