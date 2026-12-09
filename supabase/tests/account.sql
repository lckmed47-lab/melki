-- Run in the Supabase SQL editor (or via MCP). Everything rolls back: the block always raises.
-- Expected: RESULT anon_phone=denied contact=0555... hidden=null deleted_self=t other_alive=t
do $$
declare
  s uuid := gen_random_uuid(); o uuid := gen_random_uuid();
  lid bigint; anon_phone text := 'readable'; c jsonb; hidden jsonb; gone boolean; alive boolean;
begin
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
  values (s, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 's@test.local', '{}', now(), now()),
         (o, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'o@test.local', '{}', now(), now());
  update profiles set phone = '0555 12 34 56' where id = o;
  insert into listings(owner_id, deal, type, wilaya, commune, area, price, status) values (o, 'sale', 'apt', 'Oran', 'Es Senia', 90, 15000000, 'available') returning id into lid;

  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin perform phone from profiles limit 1; exception when insufficient_privilege then anon_phone := 'denied'; end;

  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', s, 'role', 'authenticated')::text, true);
  c := owner_contact(lid);

  perform set_config('request.jwt.claims', json_build_object('sub', o, 'role', 'authenticated')::text, true);
  update profiles set show_phone = false where id = o;
  perform set_config('request.jwt.claims', json_build_object('sub', s, 'role', 'authenticated')::text, true);
  hidden := owner_contact(lid);
  perform delete_my_account();

  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
  gone := not exists (select 1 from auth.users where id = s);
  alive := exists (select 1 from auth.users where id = o);
  raise exception 'RESULT anon_phone=% contact=% hidden=% deleted_self=% other_alive=%', anon_phone, c, coalesce(hidden::text, 'null'), gone, alive;
end $$;
