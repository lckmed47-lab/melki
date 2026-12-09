-- Fixes from the database, security and Supabase best-practice reviews (2026-12-09).

-- ---------------------------------------------------------------------------
-- 1. Saved searches: a malformed filter must never block listing approval
-- ---------------------------------------------------------------------------
create or replace function public.filters_ok(f jsonb) returns boolean
language plpgsql immutable set search_path = public as $$
begin
  perform (f->>'budget')::bigint, (f->>'areaMin')::int, (f->>'roomsMin')::int, (f->>'floorMax')::int,
          (f->>'elevator')::boolean, (f->>'garage')::boolean, (f->>'facilities')::boolean, (f->>'verified')::boolean;
  return jsonb_typeof(f) = 'object' and pg_column_size(f) < 2000;
exception when others then return false;
end $$;

delete from public.saved_searches where not public.filters_ok(filters);
alter table public.saved_searches add constraint saved_searches_filters_ok check (public.filters_ok(filters));

create or replace function public.listing_matches(l public.listings, f jsonb) returns boolean
language plpgsql immutable set search_path = public as $$
begin
  return
    (coalesce(f->>'wilaya','all') in ('all','') or l.wilaya = f->>'wilaya')
    and (coalesce(f->>'commune','all') in ('all','') or l.commune = f->>'commune')
    and (coalesce(f->>'deal','') = '' or l.deal = f->>'deal')
    and (coalesce(f->>'type','all') in ('all','') or l.type = f->>'type')
    and (coalesce((f->>'budget')::bigint,0) = 0 or l.price <= (f->>'budget')::bigint)
    and (coalesce((f->>'areaMin')::int,0) = 0 or l.area >= (f->>'areaMin')::int)
    and (coalesce((f->>'roomsMin')::int,0) = 0 or l.rooms >= (f->>'roomsMin')::int)
    and (coalesce((f->>'floorMax')::int,-1) < 0 or l.floor <= (f->>'floorMax')::int)
    and (not coalesce((f->>'elevator')::boolean,false) or l.elevator)
    and (not coalesce((f->>'garage')::boolean,false) or l.garage)
    and (coalesce(f->>'condition','all') in ('all','') or l.condition = f->>'condition')
    and (not coalesce((f->>'facilities')::boolean,false) or l.facilities)
    and (not coalesce((f->>'verified')::boolean,false) or l.verified);
exception when others then return false;
end $$;

-- at most 20 alerts per user
create or replace function public.limit_saved_searches() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from saved_searches where user_id = new.user_id) >= 20 then
    raise exception 'too many alerts';
  end if;
  return new;
end $$;
create trigger saved_searches_limit before insert on public.saved_searches
  for each row execute function public.limit_saved_searches();

-- ---------------------------------------------------------------------------
-- 2. Trusted = admin or a non-API database session (allowlist, not denylist)
-- ---------------------------------------------------------------------------
create or replace function public.is_trusted() returns boolean
language sql stable security definer set search_path = public as $$
  -- API requests (session_user = authenticator) are never trusted unless admin or service role.
  -- Direct database sessions are trusted unless they impersonate an API role (used by tests).
  select public.is_admin()
      or coalesce(auth.role(), '') = 'service_role'
      or (session_user not in ('authenticator', 'anon', 'authenticated')
          and coalesce(auth.role(), '') not in ('anon', 'authenticated'));
$$;

-- ---------------------------------------------------------------------------
-- 3. Listings: editing key facts sends a published listing back to review
-- ---------------------------------------------------------------------------
create or replace function public.guard_listing() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if public.is_trusted() then return new; end if;
  if tg_op = 'INSERT' then
    new.status := 'pending'; new.verified := false; new.views := 0; new.is_demo := false; new.reject_reason := null;
    return new;
  end if;
  new.verified := old.verified;
  new.views := old.views;
  new.is_demo := old.is_demo;
  new.created_at := old.created_at;
  if new.status <> old.status then
    if not (old.status in ('available','rented','sold') and new.status in ('available','rented','sold')) then
      new.status := old.status;
    end if;
  end if;
  -- price and description stay freely editable (price changes notify favorites)
  if new.docs is distinct from old.docs or old.status = 'rejected'
     or (new.deal, new.type, new.wilaya, new.commune, new.address, new.area, new.rooms, new.floor, new.lat, new.lng, new.photos)
        is distinct from
        (old.deal, old.type, old.wilaya, old.commune, old.address, old.area, old.rooms, old.floor, old.lat, old.lng, old.photos) then
    new.status := 'pending'; new.verified := false; new.reject_reason := null;
  end if;
  return new;
end $$;

-- approving a previously rejected listing behaves like a first approval
create or replace function public.on_listing_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into listing_events(listing_id, kind) values (new.id, case when new.status = 'pending' then 'submitted' else 'published' end);
    return new;
  end if;

  if new.status is distinct from old.status then
    if old.status in ('pending','rejected') and new.status = 'available' then
      insert into listing_events(listing_id, kind) values (new.id, 'published');
      if new.owner_id is not null then
        insert into notifications(user_id, kind, listing_id) values (new.owner_id, 'approved', new.id);
      end if;
      insert into notifications(user_id, kind, listing_id, data)
        select s.user_id, 'new_match', new.id, jsonb_build_object('search_id', s.id)
        from saved_searches s
        where s.user_id is distinct from new.owner_id
          and coalesce(s.filters->>'deal', new.deal) = new.deal
          and listing_matches(new, s.filters);
    elsif new.status = 'rejected' then
      insert into listing_events(listing_id, kind, data) values (new.id, 'rejected', jsonb_build_object('reason', new.reject_reason));
      if new.owner_id is not null then
        insert into notifications(user_id, kind, listing_id, data) values (new.owner_id, 'rejected', new.id, jsonb_build_object('reason', new.reject_reason));
      end if;
    elsif new.status = 'pending' then
      insert into listing_events(listing_id, kind) values (new.id, 'submitted');
    else
      insert into listing_events(listing_id, kind, data) values (new.id, 'status', jsonb_build_object('from', old.status, 'to', new.status));
      insert into notifications(user_id, kind, listing_id, data)
        select f.user_id, 'status_change', new.id, jsonb_build_object('status', new.status)
        from favorites f where f.listing_id = new.id;
    end if;
  end if;

  if new.verified and not old.verified then
    insert into listing_events(listing_id, kind) values (new.id, 'verified');
  end if;

  if new.price <> old.price and new.status <> 'pending' then
    insert into listing_events(listing_id, kind, data) values (new.id, 'price', jsonb_build_object('from', old.price, 'to', new.price));
    insert into notifications(user_id, kind, listing_id, data)
      select f.user_id, 'price_change', new.id, jsonb_build_object('from', old.price, 'to', new.price)
      from favorites f where f.listing_id = new.id;
  end if;
  return new;
end $$;

create or replace function public.increment_views(p_id bigint) returns void
language sql security definer set search_path = public as $$
  update public.listings set views = views + 1 where id = p_id and status in ('available','rented','sold');
$$;

-- ---------------------------------------------------------------------------
-- 4. Profiles: hide the ID document path, re-review a replaced ID document
-- ---------------------------------------------------------------------------
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_trusted() then
    if new.role = 'admin' and old.role <> 'admin' then new.role := old.role; end if;
    if new.id_status in ('verified','rejected') and new.id_status <> old.id_status then new.id_status := old.id_status; end if;
    -- a new ID document always needs a new review
    if new.id_doc_path is distinct from old.id_doc_path then new.id_status := 'pending'; end if;
    -- a verified status can only be lost through a new document
    if old.id_status = 'verified' and new.id_doc_path is not distinct from old.id_doc_path then new.id_status := 'verified'; end if;
    new.full_name := left(new.full_name, 80);
  end if;
  return new;
end $$;

revoke select on public.profiles from anon, authenticated;
grant select (id, full_name, role, id_status, lang, created_at) on public.profiles to anon, authenticated;

create or replace function public.my_id_doc() returns text
language sql stable security definer set search_path = public as $$
  select id_doc_path from profiles where id = auth.uid();
$$;
create or replace function public.admin_id_doc(p uuid) returns text
language sql stable security definer set search_path = public as $$
  select id_doc_path from profiles where id = p and public.is_admin();
$$;
revoke execute on function public.my_id_doc(), public.admin_id_doc(uuid) from public, anon;
grant execute on function public.my_id_doc(), public.admin_id_doc(uuid) to authenticated;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role, lang)
  values (
    new.id,
    left(coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), split_part(new.email, '@', 1)), 80),
    case when new.raw_user_meta_data->>'role' = 'owner' then 'owner' else 'seeker' end,
    case when new.raw_user_meta_data->>'lang' in ('fr','ar','en') then new.raw_user_meta_data->>'lang' else 'fr' end
  );
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- 5. Conversations and visits only on published listings; strict visit rules
-- ---------------------------------------------------------------------------
create or replace function public.set_conversation_owner() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  select owner_id into new.owner_id from listings where id = new.listing_id and status in ('available','rented','sold');
  if not found or new.owner_id is null then raise exception 'listing not available'; end if;
  if new.owner_id = new.seeker_id then raise exception 'cannot message yourself'; end if;
  return new;
end $$;

create or replace function public.on_visit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    select owner_id into new.owner_id from listings where id = new.listing_id and status = 'available';
    if not found or new.owner_id is null or new.owner_id = new.seeker_id then raise exception 'visit not possible for this listing'; end if;
    new.status := 'pending';
    new.note := left(new.note, 500);
    return new;
  end if;
  new.listing_id := old.listing_id; new.seeker_id := old.seeker_id; new.owner_id := old.owner_id;
  new.day := old.day; new.slot := old.slot; new.note := old.note; new.created_at := old.created_at;
  if new.status <> old.status and not public.is_trusted() then
    if not (
      (old.status = 'pending' and new.status in ('accepted','declined') and auth.uid() = old.owner_id) or
      (old.status = 'accepted' and new.status = 'declined' and auth.uid() = old.owner_id) or
      (old.status in ('pending','accepted') and new.status = 'cancelled' and auth.uid() = old.seeker_id)
    ) then
      new.status := old.status;
    end if;
  end if;
  return new;
end $$;

create unique index if not exists visits_one_open on public.visits (listing_id, seeker_id, day, slot)
  where status in ('pending','accepted');

alter table public.messages add constraint messages_size check (char_length(body) <= 4000 and pg_column_size(data) < 4000);

-- one unread "message" notification per conversation is enough
create or replace function public.on_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare c conversations; target uuid;
begin
  select * into c from conversations where id = new.conversation_id;
  update conversations set last_message_at = new.created_at where id = c.id;
  target := case when new.sender_id = c.seeker_id then c.owner_id else c.seeker_id end;
  if target is not null and not exists (
    select 1 from notifications where user_id = target and kind = 'message' and not read and (data->>'conversation_id')::bigint = c.id
  ) then
    insert into notifications(user_id, kind, listing_id, data)
      values (target, 'message', c.listing_id, jsonb_build_object('conversation_id', c.id));
  end if;
  return new;
end $$;

revoke execute on function public.guard_listing(), public.guard_profile(), public.handle_new_user(), public.on_listing_change(),
  public.on_message(), public.on_visit(), public.set_conversation_owner(), public.limit_saved_searches()
  from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 6. RLS policies: evaluate auth.uid() / is_admin() once per query
-- ---------------------------------------------------------------------------
drop policy "update own profile" on public.profiles;
drop policy "admin updates profiles" on public.profiles;
create policy "update own profile or admin" on public.profiles for update
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));

drop policy "market_ref admin write" on public.market_ref;
create policy "market_ref admin insert" on public.market_ref for insert with check ((select public.is_admin()));
create policy "market_ref admin update" on public.market_ref for update using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "market_ref admin delete" on public.market_ref for delete using ((select public.is_admin()));

drop policy "public listings visible" on public.listings;
drop policy "owners create listings" on public.listings;
drop policy "owners update own listings" on public.listings;
drop policy "admin updates listings" on public.listings;
drop policy "owners delete own listings" on public.listings;
create policy "public listings visible" on public.listings for select
  using (status in ('available','rented','sold') or owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "owners create listings" on public.listings for insert
  with check (owner_id = (select auth.uid()));
create policy "owners or admin update listings" on public.listings for update
  using (owner_id = (select auth.uid()) or (select public.is_admin()))
  with check (owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "owners or admin delete listings" on public.listings for delete
  using (owner_id = (select auth.uid()) or (select public.is_admin()));

drop policy "own favorites" on public.favorites;
create policy "own favorites" on public.favorites for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy "own saved searches" on public.saved_searches;
create policy "own saved searches" on public.saved_searches for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy "read own notifications" on public.notifications;
drop policy "mark own notifications" on public.notifications;
drop policy "delete own notifications" on public.notifications;
create policy "read own notifications" on public.notifications for select using (user_id = (select auth.uid()));
create policy "mark own notifications" on public.notifications for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "delete own notifications" on public.notifications for delete using (user_id = (select auth.uid()));

drop policy "participants read conversations" on public.conversations;
drop policy "seekers start conversations" on public.conversations;
create policy "participants read conversations" on public.conversations for select
  using (seeker_id = (select auth.uid()) or owner_id = (select auth.uid()));
create policy "seekers start conversations" on public.conversations for insert
  with check (seeker_id = (select auth.uid()));

drop policy "participants read messages" on public.messages;
drop policy "participants send messages" on public.messages;
create policy "participants read messages" on public.messages for select
  using (exists (select 1 from conversations c where c.id = conversation_id and (c.seeker_id = (select auth.uid()) or c.owner_id = (select auth.uid()))));
create policy "participants send messages" on public.messages for insert
  with check (sender_id = (select auth.uid()) and exists (select 1 from conversations c where c.id = conversation_id and (c.seeker_id = (select auth.uid()) or c.owner_id = (select auth.uid()))));

drop policy "participants read visits" on public.visits;
drop policy "seekers request visits" on public.visits;
drop policy "participants update visits" on public.visits;
create policy "participants read visits" on public.visits for select
  using (seeker_id = (select auth.uid()) or owner_id = (select auth.uid()));
create policy "seekers request visits" on public.visits for insert
  with check (seeker_id = (select auth.uid()) and day >= current_date);
create policy "participants update visits" on public.visits for update
  using (seeker_id = (select auth.uid()) or owner_id = (select auth.uid()))
  with check (seeker_id = (select auth.uid()) or owner_id = (select auth.uid()));

drop policy "photos upload own folder" on storage.objects;
drop policy "photos delete own" on storage.objects;
drop policy "private docs read own or admin" on storage.objects;
drop policy "private docs upload own folder" on storage.objects;
drop policy "private docs delete own" on storage.objects;
create policy "photos upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "photos delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "private docs read own or admin" on storage.objects for select to authenticated
  using (bucket_id in ('listing-docs','identity') and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));
create policy "private docs upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id in ('listing-docs','identity') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "private docs delete own" on storage.objects for delete to authenticated
  using (bucket_id in ('listing-docs','identity') and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------------------------------------------------------------------------
-- 7. Storage: images only for photos, images/PDF for documents, size caps
-- ---------------------------------------------------------------------------
update storage.buckets set file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'] where id = 'listing-photos';
update storage.buckets set file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf'] where id in ('listing-docs','identity');

-- ---------------------------------------------------------------------------
-- 8. Indexes for foreign keys, policies and the app's queries
-- ---------------------------------------------------------------------------
drop index if exists public.listings_owner_idx;
create index if not exists listings_owner_created_idx on public.listings (owner_id, created_at desc);
create index if not exists listings_pending_idx on public.listings (created_at) where status = 'pending';
create index if not exists listings_public_recent_idx on public.listings (deal, wilaya, created_at desc) where status in ('available','rented','sold');
create index if not exists visits_seeker_idx on public.visits (seeker_id, day);
create index if not exists visits_owner_idx on public.visits (owner_id, status);
create index if not exists visits_listing_idx on public.visits (listing_id);
create index if not exists visits_created_idx on public.visits (created_at);
create index if not exists conv_seeker_idx on public.conversations (seeker_id, last_message_at desc);
create index if not exists conv_owner_idx on public.conversations (owner_id, last_message_at desc);
create index if not exists favorites_listing_idx on public.favorites (listing_id);
create index if not exists notifications_listing_idx on public.notifications (listing_id);
create index if not exists notifications_unread_idx on public.notifications (user_id) where not read;
create index if not exists messages_sender_idx on public.messages (sender_id);
create index if not exists messages_created_idx on public.messages (created_at);
create index if not exists saved_searches_user_idx on public.saved_searches (user_id, created_at desc);
create index if not exists listing_events_created_idx on public.listing_events (created_at desc);
create index if not exists profiles_idpending_idx on public.profiles (created_at) where id_status = 'pending';
create index if not exists profiles_created_idx on public.profiles (created_at desc);
