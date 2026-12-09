# Supabase patterns (copy from MELKI `supabase/migrations/`)

Apply each migration file with the Supabase MCP `apply_migration` (`project_id`, snake_case `name`, full SQL). Create a project with `create_project` (free = $0, ask which org). Get keys with `get_publishable_keys` (use the `sb_publishable_…` key in the client).

## Building blocks
- **profiles** table keyed by `auth.users.id`, filled by an `after insert on auth.users` trigger `handle_new_user()` reading `raw_user_meta_data` (validate `lang`, cap `full_name` length).
- **is_admin()** `language sql stable security definer set search_path = public` → `exists(select 1 from profiles where id = auth.uid() and role='admin')`. Must stay executable by anon/authenticated because RLS calls it.
- **is_trusted()** = admin OR `auth.role()='service_role'` OR (session_user not in ('authenticator','anon','authenticated') AND claims role not in ('anon','authenticated')). API requests are never trusted; SQL editor / MCP sessions are, unless a test impersonates a role.
- **Guard triggers** (`before insert or update`), skipped when `is_trusted()`:
  - listings: on insert force `status='pending'`, `verified=false`; on update pin `verified`, `views`, `is_demo`, `created_at`; owner may only move between `available/rented/sold`; changing key facts or documents sends it back to `pending`.
  - profiles: block self-promotion to admin and self-verification; new ID document → `id_status='pending'`.
  - visits: only the owner accepts/declines, only the seeker cancels; day/slot/note frozen after insert; insert only on published listings.
- **Event/notification trigger** (`after insert or update` on listings): history rows (`listing_events`), notify owner on approve/reject, notify favoriters on status/price change, notify saved-search matches on publish (tolerant `listing_matches()` with `exception when others then return false` + a `check (filters_ok(filters))` constraint).
- **RLS style**: always `(select auth.uid())` and `(select public.is_admin())` in policies; one policy per action (merge owner/admin with OR) to avoid "multiple permissive policies"; explicit `with check`.
- **Private columns**: `revoke select on profiles from anon, authenticated; grant select (id, full_name, role, id_status, lang, created_at) …` then expose private fields only through RPCs (`my_private_profile()`, `admin_id_doc(uuid)`, `owner_contact(listing)`). Frontend must then select explicit columns, never `*`, from that table.
- **Storage**: buckets `listing-photos` (public, images ≤5 MB, jpeg/png/webp), `listing-docs` and `identity` (private, images/PDF ≤10 MB). Policies: insert/delete only in `(storage.foldername(name))[1] = (select auth.uid())::text`; private read = own folder or admin. Open private files with `createSignedUrl(path, 600)`.
- **Indexes**: every FK, every policy column, partial indexes for queues (`where status='pending'`, unread notifications), `(owner_id, created_at desc)`.
- **Hardening**: `revoke execute … from public, anon, authenticated` on every trigger function; `set search_path = public` everywhere; advisors left only on intentional RPCs.
- **Realtime**: `alter publication supabase_realtime add table messages, notifications`; client subscribes per conversation / per user and cleans up with `removeChannel`.

## Testing database rules without leaving data
A `do $$ … $$` block that inserts throwaway `auth.users` rows, switches identity with
`perform set_config('role','authenticated',true); perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role','authenticated')::text, true);`,
exercises the rules, and ends with `raise exception 'RESULT …'` so everything rolls back and the result string is the output. Keep these in `supabase/tests/*.sql` with the expected RESULT line in a comment.

## Seeding
Demo rows with `is_demo = true` (no owner), generated with `generate_series` + `setseed()`, realistic prices from a `market_ref` table (price per m² by wilaya/type/deal). Admin panel button deletes them all.
