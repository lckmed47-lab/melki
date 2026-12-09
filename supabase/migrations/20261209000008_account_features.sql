-- Phone / WhatsApp contact, private profile fields, account deletion.

alter table public.profiles
  add column if not exists phone text check (phone is null or phone ~ '^\+?[0-9 ]{9,16}$'),
  add column if not exists show_phone boolean not null default true;
-- phone/show_phone are NOT in the column grant from migration 006, so the public API cannot read them.

-- The signed-in user's own private fields
create or replace function public.my_private_profile() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('phone', phone, 'show_phone', show_phone) from profiles where id = auth.uid();
$$;

-- Owner phone for a published listing, for signed-in users only, unless the owner hid it
create or replace function public.owner_contact(p_listing bigint) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when p.phone is null or not p.show_phone then null
              else jsonb_build_object('phone', p.phone,
                     'whatsapp', regexp_replace(case when p.phone like '0%' then '213' || substr(regexp_replace(p.phone, '\D', '', 'g'), 2)
                                                     else regexp_replace(p.phone, '\D', '', 'g') end, '\D', '', 'g')) end
  from listings l join profiles p on p.id = l.owner_id
  where l.id = p_listing and l.status in ('available','rented','sold') and auth.uid() is not null;
$$;

-- Permanently delete the caller's account (profile, listings, messages... cascade)
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on function public.my_private_profile(), public.owner_contact(bigint), public.delete_my_account() from public, anon;
grant execute on function public.my_private_profile(), public.owner_contact(bigint), public.delete_my_account() to authenticated;
