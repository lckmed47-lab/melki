-- MELKI: real-estate sale & rental platform for Algeria
-- Schema, row-level security, triggers, storage buckets.

-- ============ profiles ============
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'seeker' check (role in ('seeker','owner','admin')),
  id_status text not null default 'none' check (id_status in ('none','pending','verified','rejected')),
  id_doc_path text,
  lang text not null default 'fr' check (lang in ('fr','ar','en')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role, lang)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    case when new.raw_user_meta_data->>'role' = 'owner' then 'owner' else 'seeker' end,
    coalesce(nullif(new.raw_user_meta_data->>'lang', ''), 'fr')
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- users may not promote themselves or self-verify
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    if new.role = 'admin' and old.role <> 'admin' then new.role := old.role; end if;
    if new.id_status in ('verified','rejected') and new.id_status <> old.id_status then new.id_status := old.id_status; end if;
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile();

create policy "profiles readable by everyone" on public.profiles for select using (true);
create policy "update own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "admin updates profiles" on public.profiles for update using (public.is_admin());

-- ============ market reference (editable by admins) ============
create table public.market_ref (
  wilaya text not null,
  type text not null check (type in ('apt','shop','villa')),
  deal text not null check (deal in ('sale','rent')),
  price_m2 numeric not null,
  primary key (wilaya, type, deal)
);
alter table public.market_ref enable row level security;
create policy "market_ref readable" on public.market_ref for select using (true);
create policy "market_ref admin write" on public.market_ref for all using (public.is_admin()) with check (public.is_admin());

-- ============ listings ============
create table public.listings (
  id bigint generated always as identity primary key,
  owner_id uuid references public.profiles(id) on delete cascade,
  is_demo boolean not null default false,
  deal text not null check (deal in ('sale','rent')),
  type text not null check (type in ('apt','shop','villa')),
  wilaya text not null,
  commune text not null default '',
  address text not null default '',
  lat double precision,
  lng double precision,
  area int not null check (area > 0),
  rooms int not null default 0,
  baths int not null default 1,
  floor int not null default 0,
  elevator boolean not null default false,
  garage boolean not null default false,
  condition text not null default 'ready' check (condition in ('ready','construction')),
  facilities boolean not null default false,
  price bigint not null check (price > 0),
  description text not null default '',
  docs jsonb not null default '{"livret":false,"acte":false,"permis":false,"conf":false,"seing":false}',
  photos text[] not null default '{}',
  status text not null default 'pending' check (status in ('pending','available','rented','sold','rejected')),
  verified boolean not null default false,
  reject_reason text,
  views int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index listings_search_idx on public.listings (status, wilaya, deal, type);
create index listings_owner_idx on public.listings (owner_id);
alter table public.listings enable row level security;

create policy "public listings visible" on public.listings for select
  using (status in ('available','rented','sold') or owner_id = auth.uid() or public.is_admin());
create policy "owners create listings" on public.listings for insert
  with check (owner_id = auth.uid());
create policy "owners update own listings" on public.listings for update
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "admin updates listings" on public.listings for update using (public.is_admin());
create policy "owners delete own listings" on public.listings for delete using (owner_id = auth.uid() or public.is_admin());

-- owners cannot self-publish or self-verify; edits to key facts send it back to review
create or replace function public.guard_listing() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.status := 'pending'; new.verified := false; new.views := 0; new.is_demo := false; new.reject_reason := null;
    return new;
  end if;
  new.verified := old.verified;
  new.views := old.views;
  new.is_demo := old.is_demo;
  -- allowed owner status moves: available <-> rented/sold
  if new.status <> old.status then
    if not (old.status in ('available','rented','sold') and new.status in ('available','rented','sold')) then
      new.status := old.status;
    end if;
  end if;
  -- changing documents or a rejected listing being edited -> back to review
  if new.docs is distinct from old.docs or old.status = 'rejected' then
    new.status := 'pending'; new.verified := false; new.reject_reason := null;
  end if;
  return new;
end $$;
create trigger listings_guard before insert or update on public.listings
  for each row execute function public.guard_listing();

create or replace function public.increment_views(p_id bigint) returns void
language sql security definer set search_path = public as $$
  update public.listings set views = views + 1 where id = p_id and status <> 'pending';
$$;

-- ============ listing history ============
create table public.listing_events (
  id bigint generated always as identity primary key,
  listing_id bigint not null references public.listings(id) on delete cascade,
  kind text not null,       -- published | verified | price | status | submitted | rejected
  data jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index listing_events_listing_idx on public.listing_events (listing_id, created_at);
alter table public.listing_events enable row level security;
create policy "events follow listing visibility" on public.listing_events for select
  using (exists (select 1 from public.listings l where l.id = listing_id));

-- ============ favorites, saved searches, notifications ============
create table public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id bigint not null references public.listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);
alter table public.favorites enable row level security;
create policy "own favorites" on public.favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.saved_searches (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  filters jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.saved_searches enable row level security;
create policy "own saved searches" on public.saved_searches for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,       -- status_change | new_match | visit_request | visit_answer | approved | rejected | message | id_verified
  listing_id bigint references public.listings(id) on delete cascade,
  data jsonb not null default '{}',
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
alter table public.notifications enable row level security;
create policy "read own notifications" on public.notifications for select using (user_id = auth.uid());
create policy "mark own notifications" on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own notifications" on public.notifications for delete using (user_id = auth.uid());

-- does a listing match a saved search's filters?
create or replace function public.listing_matches(l public.listings, f jsonb) returns boolean
language sql immutable as $$
  select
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
$$;

-- history + notifications when a listing changes
create or replace function public.on_listing_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into listing_events(listing_id, kind) values (new.id, case when new.status = 'pending' then 'submitted' else 'published' end);
    return new;
  end if;

  if new.status is distinct from old.status then
    if old.status = 'pending' and new.status = 'available' then
      insert into listing_events(listing_id, kind) values (new.id, 'published');
      if new.owner_id is not null then
        insert into notifications(user_id, kind, listing_id) values (new.owner_id, 'approved', new.id);
      end if;
      -- alert people whose saved search matches
      insert into notifications(user_id, kind, listing_id, data)
        select s.user_id, 'new_match', new.id, jsonb_build_object('search_id', s.id)
        from saved_searches s
        where listing_matches(new, s.filters) and s.user_id is distinct from new.owner_id;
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
create trigger listings_after after insert or update on public.listings
  for each row execute function public.on_listing_change();

-- ============ conversations & messages ============
create table public.conversations (
  id bigint generated always as identity primary key,
  listing_id bigint not null references public.listings(id) on delete cascade,
  seeker_id uuid not null references public.profiles(id) on delete cascade,
  owner_id uuid references public.profiles(id) on delete cascade,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (listing_id, seeker_id)
);
alter table public.conversations enable row level security;
create policy "participants read conversations" on public.conversations for select
  using (seeker_id = auth.uid() or owner_id = auth.uid());
create policy "seekers start conversations" on public.conversations for insert
  with check (seeker_id = auth.uid());

create or replace function public.set_conversation_owner() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  select owner_id into new.owner_id from listings where id = new.listing_id;
  if new.owner_id = new.seeker_id then raise exception 'cannot message yourself'; end if;
  return new;
end $$;
create trigger conversations_owner before insert on public.conversations
  for each row execute function public.set_conversation_owner();

create table public.messages (
  id bigint generated always as identity primary key,
  conversation_id bigint not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'text' check (kind in ('text','location','visit')),
  body text not null default '',
  data jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index messages_conv_idx on public.messages (conversation_id, created_at);
alter table public.messages enable row level security;
create policy "participants read messages" on public.messages for select
  using (exists (select 1 from conversations c where c.id = conversation_id and (c.seeker_id = auth.uid() or c.owner_id = auth.uid())));
create policy "participants send messages" on public.messages for insert
  with check (sender_id = auth.uid() and exists (select 1 from conversations c where c.id = conversation_id and (c.seeker_id = auth.uid() or c.owner_id = auth.uid())));

create or replace function public.on_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare c conversations;
begin
  select * into c from conversations where id = new.conversation_id;
  update conversations set last_message_at = new.created_at where id = c.id;
  if c.owner_id is not null then
    insert into notifications(user_id, kind, listing_id, data)
      values (case when new.sender_id = c.seeker_id then c.owner_id else c.seeker_id end, 'message', c.listing_id, jsonb_build_object('conversation_id', c.id));
  end if;
  return new;
end $$;
create trigger messages_after after insert on public.messages
  for each row execute function public.on_message();

-- ============ visits ============
create table public.visits (
  id bigint generated always as identity primary key,
  listing_id bigint not null references public.listings(id) on delete cascade,
  seeker_id uuid not null references public.profiles(id) on delete cascade,
  owner_id uuid references public.profiles(id) on delete cascade,
  day date not null,
  slot text not null check (slot in ('morning','afternoon','evening')),
  note text not null default '',
  status text not null default 'pending' check (status in ('pending','accepted','declined','cancelled')),
  created_at timestamptz not null default now()
);
alter table public.visits enable row level security;
create policy "participants read visits" on public.visits for select using (seeker_id = auth.uid() or owner_id = auth.uid());
create policy "seekers request visits" on public.visits for insert with check (seeker_id = auth.uid() and day >= current_date);
create policy "participants update visits" on public.visits for update using (seeker_id = auth.uid() or owner_id = auth.uid());

create or replace function public.on_visit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    select owner_id into new.owner_id from listings where id = new.listing_id;
    if new.owner_id is null or new.owner_id = new.seeker_id then raise exception 'visit not possible for this listing'; end if;
    new.status := 'pending';
    return new;
  end if;
  -- only the owner answers; only the seeker cancels
  if new.status <> old.status then
    if new.status in ('accepted','declined') and auth.uid() is distinct from old.owner_id then new.status := old.status; end if;
    if new.status = 'cancelled' and auth.uid() is distinct from old.seeker_id then new.status := old.status; end if;
  end if;
  new.listing_id := old.listing_id; new.seeker_id := old.seeker_id; new.owner_id := old.owner_id;
  return new;
end $$;
create trigger visits_guard before insert or update on public.visits
  for each row execute function public.on_visit();

create or replace function public.on_visit_after() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into notifications(user_id, kind, listing_id, data)
      values (new.owner_id, 'visit_request', new.listing_id, jsonb_build_object('visit_id', new.id, 'day', new.day, 'slot', new.slot));
  elsif new.status <> old.status and new.status in ('accepted','declined') then
    insert into notifications(user_id, kind, listing_id, data)
      values (new.seeker_id, 'visit_answer', new.listing_id, jsonb_build_object('visit_id', new.id, 'status', new.status, 'day', new.day, 'slot', new.slot));
  end if;
  return new;
end $$;
create trigger visits_after after insert or update on public.visits
  for each row execute function public.on_visit_after();

-- ============ identity verification notification ============
create or replace function public.on_profile_verified() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.id_status <> old.id_status and new.id_status in ('verified','rejected') then
    insert into notifications(user_id, kind, data) values (new.id, 'id_' || new.id_status, '{}');
  end if;
  return new;
end $$;
create trigger profiles_after after update on public.profiles
  for each row execute function public.on_profile_verified();

-- ============ smart price estimate ============
-- Median price/m² of comparable public listings, blended with the reference price,
-- then adjusted for documents, condition, floor/elevator and garage.
create or replace function public.price_estimate(
  p_wilaya text, p_type text, p_deal text, p_area int,
  p_condition text default 'ready', p_floor int default 0, p_elevator boolean default false,
  p_garage boolean default false, p_docs jsonb default '{}', p_exclude bigint default null
) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  med numeric; n int; ref numeric; m2 numeric; k numeric := 1; mid numeric; rnd numeric;
begin
  select percentile_cont(0.5) within group (order by price::numeric / area), count(*)
    into med, n
    from listings
    where status in ('available','rented','sold') and wilaya = p_wilaya and type = p_type and deal = p_deal
      and (p_exclude is null or id <> p_exclude);
  select price_m2 into ref from market_ref where wilaya = p_wilaya and type = p_type and deal = p_deal;
  if ref is null then
    select avg(price_m2) into ref from market_ref where type = p_type and deal = p_deal;
  end if;
  if ref is null and med is null then return null; end if;
  m2 := (coalesce(med,0) * coalesce(n,0) + coalesce(ref, med) * 3) / (coalesce(n,0) + 3);

  if coalesce((p_docs->>'livret')::boolean,false) then k := k * 1.05;
  elsif coalesce((p_docs->>'acte')::boolean,false) then k := k * 1.02;
  elsif coalesce((p_docs->>'seing')::boolean,false) then k := k * 0.84;
  else k := k * 0.92; end if;
  if p_condition = 'construction' then k := k * 0.90; end if;
  if p_type = 'apt' then
    if p_floor >= 4 and not p_elevator then k := k * 0.94; end if;
    if p_floor = 0 then k := k * 0.97; end if;
  end if;
  if p_garage then k := k * 1.03; end if;

  mid := m2 * k * p_area;
  rnd := case when p_deal = 'sale' then 100000 else 1000 end;
  return jsonb_build_object(
    'lo', round(mid * 0.91 / rnd) * rnd,
    'hi', round(mid * 1.09 / rnd) * rnd,
    'mid', round(mid / rnd) * rnd,
    'm2', round(m2 * k),
    'n', coalesce(n,0)
  );
end $$;

-- ============ storage ============
insert into storage.buckets (id, name, public) values
  ('listing-photos', 'listing-photos', true),
  ('listing-docs', 'listing-docs', false),
  ('identity', 'identity', false)
on conflict (id) do nothing;

create policy "photos public read" on storage.objects for select using (bucket_id = 'listing-photos');
create policy "photos upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "private docs read own or admin" on storage.objects for select to authenticated
  using (bucket_id in ('listing-docs','identity') and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "private docs upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id in ('listing-docs','identity') and (storage.foldername(name))[1] = auth.uid()::text);
create policy "private docs delete own" on storage.objects for delete to authenticated
  using (bucket_id in ('listing-docs','identity') and (storage.foldername(name))[1] = auth.uid()::text);

-- realtime for live chat and notifications
alter publication supabase_realtime add table public.messages, public.notifications;
