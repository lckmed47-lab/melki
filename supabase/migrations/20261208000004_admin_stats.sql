-- Aggregate numbers for the admin dashboard (admins only).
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
revoke execute on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;
