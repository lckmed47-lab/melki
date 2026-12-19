-- =====================================================================
--  12 · الكراء باليوم أو بالشهر أو بالسنة
--  - عمود rent_period في الإعلانات ('day' | 'month' | 'year'). البيع يبقى 'month' ولا يُستعمل.
--  - price_estimate يقبل p_period: يحوّل الإعلانات المشابهة إلى ما يعادل الشهر،
--    ثم يعطي التقدير بالمدة المطلوبة.
--      يوم  : الكراء القصير أغلى بكثير، اليوم ≈ الشهر / 10  ⇒ الشهر ≈ اليوم × 10
--      سنة  : السنة = الشهر × 12
--  - listing_matches (التنبيهات) يحترم فلتر rentPeriod.
-- =====================================================================

alter table melki.listings
  add column if not exists rent_period text not null default 'month'
  check (rent_period in ('day', 'month', 'year'));

create index if not exists listings_rent_period_idx on melki.listings (deal, rent_period);

-- monthly equivalent of a rent price
create or replace function melki.rent_month_factor(p_period text) returns numeric
language sql immutable set search_path = melki as $$
  select case p_period when 'day' then 10 when 'year' then 1.0 / 12 else 1 end::numeric
$$;

drop function if exists melki.price_estimate(text, text, text, integer, text, integer, boolean, boolean, jsonb, bigint);

create function melki.price_estimate(
  p_wilaya text, p_type text, p_deal text, p_area int,
  p_condition text default 'ready', p_floor int default 0, p_elevator boolean default false,
  p_garage boolean default false, p_docs jsonb default '{}', p_exclude bigint default null,
  p_period text default 'month'
) returns jsonb
language plpgsql stable security definer set search_path = melki as $$
declare
  med numeric; n int; ref numeric; m2 numeric; k numeric := 1; mid numeric; rnd numeric; f numeric := 1;
begin
  if p_deal = 'rent' and p_period in ('day', 'year') then f := 1 / melki.rent_month_factor(p_period); end if;

  select percentile_cont(0.5) within group (
           order by price::numeric * (case when deal = 'rent' then melki.rent_month_factor(rent_period) else 1 end) / area),
         count(*)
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

  mid := m2 * k * p_area * f;
  rnd := case when p_deal = 'sale' then 100000
              when p_period = 'day' then 100
              when p_period = 'year' then 10000
              else 1000 end;
  return jsonb_build_object(
    'lo', round(mid * 0.91 / rnd) * rnd,
    'hi', round(mid * 1.09 / rnd) * rnd,
    'mid', round(mid / rnd) * rnd,
    'm2', round(m2 * k * f),
    'n', coalesce(n,0)
  );
end $$;

grant execute on function melki.price_estimate(text, text, text, integer, text, integer, boolean, boolean, jsonb, bigint, text)
  to anon, authenticated, service_role;

create or replace function melki.listing_matches(l melki.listings, f jsonb) returns boolean
language plpgsql immutable set search_path = melki as $$
begin
  return
    (coalesce(f->>'wilaya','all') in ('all','') or l.wilaya = f->>'wilaya')
    and (coalesce(f->>'commune','all') in ('all','') or l.commune = f->>'commune')
    and (coalesce(f->>'deal','') = '' or l.deal = f->>'deal')
    and (coalesce(f->>'deal','') <> 'rent' or coalesce(f->>'rentPeriod','all') in ('all','') or l.rent_period = f->>'rentPeriod')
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

notify pgrst, 'reload schema';

-- demo: one villa rented by the day (Tlemcen, summer) and one by the year (Sidi Bel Abbès)
update melki.listings set rent_period = 'day', price = 8000 where id = 41 and deal = 'rent';
update melki.listings set rent_period = 'year', price = 600000 where id = 9 and deal = 'rent';
