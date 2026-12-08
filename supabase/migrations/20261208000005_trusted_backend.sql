-- Admins, and backend sessions with no API role (SQL editor, service jobs), may bypass owner guards.
create or replace function public.is_trusted() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin()
      or coalesce(nullif(current_setting('request.jwt.claims', true), '')::json->>'role', '') not in ('anon', 'authenticated');
$$;
revoke execute on function public.is_trusted() from public, anon, authenticated;

create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_trusted() then
    if new.role = 'admin' and old.role <> 'admin' then new.role := old.role; end if;
    if new.id_status in ('verified','rejected') and new.id_status <> old.id_status then new.id_status := old.id_status; end if;
  end if;
  return new;
end $$;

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
  if new.status <> old.status then
    if not (old.status in ('available','rented','sold') and new.status in ('available','rented','sold')) then
      new.status := old.status;
    end if;
  end if;
  if new.docs is distinct from old.docs or old.status = 'rejected' then
    new.status := 'pending'; new.verified := false; new.reject_reason := null;
  end if;
  return new;
end $$;
revoke execute on function public.guard_listing(), public.guard_profile() from public, anon, authenticated;
