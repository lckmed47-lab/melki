-- Expected: RESULT second_report=blocked seeker_sees=0 admin_sees=1  (block always raises, nothing is kept)
do $$
declare s uuid := gen_random_uuid(); a uuid := gen_random_uuid(); lid bigint; twice text := 'allowed'; seen int; adm int;
begin
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
  values (s, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 's@test.local', '{}', now(), now()),
         (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'a@test.local', '{}', now(), now());
  update profiles set role = 'admin' where id = a;
  select id into lid from listings where status = 'available' limit 1;
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', s, 'role', 'authenticated')::text, true);
  insert into reports(listing_id, reporter_id, reason) values (lid, s, 'fake');
  begin insert into reports(listing_id, reporter_id, reason) values (lid, s, 'abuse'); exception when unique_violation then twice := 'blocked'; end;
  select count(*) into seen from reports;
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  select count(*) into adm from reports where reporter_id = s;
  raise exception 'RESULT second_report=% seeker_sees=% admin_sees=%', twice, seen, adm;
end $$;
