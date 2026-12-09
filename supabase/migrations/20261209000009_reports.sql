-- Users can report a suspicious listing; admins review reports.
create table public.reports (
  id bigint generated always as identity primary key,
  listing_id bigint not null references public.listings(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (reason in ('fake','wrong_price','sold','abuse','other')),
  note text not null default '' check (char_length(note) <= 500),
  status text not null default 'open' check (status in ('open','done')),
  created_at timestamptz not null default now()
);
create unique index reports_one_open on public.reports (listing_id, reporter_id) where status = 'open';
create index reports_open_idx on public.reports (created_at) where status = 'open';
create index reports_reporter_idx on public.reports (reporter_id);
alter table public.reports enable row level security;

create policy "users report published listings" on public.reports for insert
  with check (reporter_id = (select auth.uid()) and status = 'open'
              and exists (select 1 from public.listings l where l.id = listing_id and l.status in ('available','rented','sold')));
create policy "admins read reports" on public.reports for select using ((select public.is_admin()));
create policy "admins update reports" on public.reports for update using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admins delete reports" on public.reports for delete using ((select public.is_admin()));

-- admin dashboard count
create or replace function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admin only'; end if;
  return jsonb_build_object(
    'listings', (select count(*) from listings),
    'public', (select count(*) from listings where status in ('available','rented','sold')),
    'available', (select count(*) from listings where status = 'available'),
    'pending', (select count(*) from listings where status = 'pending'),
    'rejected', (select count(*) from listings where status = 'rejected'),
    'verified', (select count(*) from listings where verified),
    'demo', (select count(*) from listings where is_demo),
    'users', (select count(*) from profiles),
    'owners', (select count(*) from profiles where role = 'owner'),
    'id_pending', (select count(*) from profiles where id_status = 'pending'),
    'reports_open', (select count(*) from reports where status = 'open'),
    'visits_7d', (select count(*) from visits where created_at > now() - interval '7 days'),
    'visits_pending', (select count(*) from visits where status = 'pending'),
    'messages_7d', (select count(*) from messages where created_at > now() - interval '7 days'),
    'alerts', (select count(*) from saved_searches),
    'signups_7d', (select count(*) from profiles where created_at > now() - interval '7 days'),
    'by_wilaya', (select coalesce(jsonb_object_agg(wilaya, n), '{}') from (select wilaya, count(*) n from listings where status <> 'rejected' group by wilaya) x),
    'by_type', (select coalesce(jsonb_object_agg(type, n), '{}') from (select type, count(*) n from listings where status <> 'rejected' group by type) x),
    'by_status', (select coalesce(jsonb_object_agg(status, n), '{}') from (select status, count(*) n from listings group by status) x)
  );
end $$;
