-- Reference prices per m² (DA). Indicative starting values, editable by admins in market_ref.
insert into public.market_ref (wilaya, type, deal, price_m2) values
 ('Alger','apt','sale',330000),('Alger','villa','sale',290000),('Alger','shop','sale',420000),
 ('Alger','apt','rent',650),('Alger','villa','rent',560),('Alger','shop','rent',1300),
 ('Oran','apt','sale',210000),('Oran','villa','sale',190000),('Oran','shop','sale',280000),
 ('Oran','apt','rent',470),('Oran','villa','rent',400),('Oran','shop','rent',950),
 ('Sidi Bel Abbès','apt','sale',150000),('Sidi Bel Abbès','villa','sale',130000),('Sidi Bel Abbès','shop','sale',200000),
 ('Sidi Bel Abbès','apt','rent',330),('Sidi Bel Abbès','villa','rent',290),('Sidi Bel Abbès','shop','rent',700),
 ('Constantine','apt','sale',190000),('Constantine','villa','sale',170000),('Constantine','shop','sale',250000),
 ('Constantine','apt','rent',420),('Constantine','villa','rent',360),('Constantine','shop','rent',850),
 ('Tlemcen','apt','sale',160000),('Tlemcen','villa','sale',140000),('Tlemcen','shop','sale',210000),
 ('Tlemcen','apt','rent',340),('Tlemcen','villa','rent',300),('Tlemcen','shop','rent',720),
 ('Blida','apt','sale',200000),('Blida','villa','sale',180000),('Blida','shop','sale',260000),
 ('Blida','apt','rent',430),('Blida','villa','rent',370),('Blida','shop','rent',880)
on conflict do nothing;

-- Demo listings (is_demo = true, no owner) so the app is not empty on day one.
-- Delete them any time: delete from listings where is_demo;
alter table public.listings disable trigger listings_guard;
select setseed(0.47);
with w(name, lat, lng, communes) as (values
  ('Alger', 36.7538, 3.0588, array['Hydra','Bab Ezzouar','Chéraga','Kouba','Bir Mourad Raïs']),
  ('Oran', 35.6971, -0.6337, array['Bir El Djir','Es Senia','Akid Lotfi','Canastel']),
  ('Sidi Bel Abbès', 35.1899, -0.6308, array['Centre-ville','Sidi Djillali','Rocher','Benhamouda']),
  ('Constantine', 36.3650, 6.6147, array['Ali Mendjeli','Sidi Mabrouk','El Khroub']),
  ('Tlemcen', 34.8783, -1.3150, array['Imama','Kiffane','Mansourah']),
  ('Blida', 36.4700, 2.8277, array['Ouled Yaïch','Boufarik','Centre'])
),
g as (
  select w.*, i,
    (array['apt','apt','apt','villa','shop'])[1 + floor(random()*5)::int] as type,
    case when random() < 0.62 then 'sale' else 'rent' end as deal,
    random() as r1, random() as r2, random() as r3, random() as r4, random() as r5, random() as r6
  from w cross join generate_series(1, 8) i
),
h as (
  select g.*,
    case type when 'apt' then 55 + floor(r1*95)::int when 'villa' then 180 + floor(r1*240)::int else 25 + floor(r1*95)::int end as area,
    (array[
      '{"livret":true,"acte":false,"permis":true,"conf":true,"seing":false}',
      '{"livret":false,"acte":true,"permis":true,"conf":true,"seing":false}',
      '{"livret":false,"acte":true,"permis":true,"conf":false,"seing":false}',
      '{"livret":true,"acte":true,"permis":true,"conf":true,"seing":false}',
      '{"livret":false,"acte":false,"permis":true,"conf":false,"seing":false}',
      '{"livret":false,"acte":false,"permis":false,"conf":false,"seing":true}'
    ])[1 + floor(r2*6)::int]::jsonb as docs
  from g
)
insert into public.listings (is_demo, deal, type, wilaya, commune, address, lat, lng, area, rooms, baths, floor, elevator, garage,
  condition, facilities, price, description, docs, status, verified, views, created_at)
select true, h.deal, h.type, h.name, h.communes[1 + floor(h.r3*array_length(h.communes,1))::int], '',
  h.lat + (h.r4 - 0.5) * 0.06, h.lng + (h.r5 - 0.5) * 0.08,
  h.area,
  case h.type when 'shop' then 0 when 'apt' then greatest(1, round(h.area/38.0)::int) else 4 + floor(h.r6*4)::int end,
  case h.type when 'shop' then 1 when 'apt' then greatest(1, round(h.area/80.0)::int) else 2 + floor(h.r6*2)::int end,
  case when h.type = 'apt' then floor(h.r6*9)::int else 0 end,
  h.type = 'apt' and floor(h.r6*9)::int > 2,
  h.type = 'villa' or h.r5 < 0.35,
  case when h.deal = 'sale' and h.type <> 'shop' and h.r4 < 0.2 then 'construction' else 'ready' end,
  h.r3 < 0.3,
  case when h.deal = 'sale'
    then round(m.price_m2 * h.area * (0.82 + h.r1*0.38) / 100000) * 100000
    else round(m.price_m2 * h.area * (0.82 + h.r1*0.38) / 1000) * 1000 end,
  case h.type
    when 'apt' then 'Appartement lumineux dans une résidence sécurisée, proche de toutes commodités. Cuisine équipée, double vitrage. (Annonce de démonstration)'
    when 'villa' then 'Villa moderne avec jardin, finitions soignées, grand séjour et terrasse. Quartier résidentiel calme. (Annonce de démonstration)'
    else 'Local commercial avec grande vitrine, fort passage piéton, rideau métallique et sanitaire. (Annonce de démonstration)' end,
  h.docs,
  case when h.r2 > 0.9 then (case when h.deal = 'sale' then 'sold' else 'rented' end) else 'available' end,
  (h.docs->>'livret')::boolean or (h.docs->>'acte')::boolean,
  40 + floor(h.r5*800)::int,
  now() - (floor(h.r6*90) || ' days')::interval
from h join public.market_ref m on m.wilaya = h.name and m.type = h.type and m.deal = h.deal;

alter table public.listings enable trigger listings_guard;
