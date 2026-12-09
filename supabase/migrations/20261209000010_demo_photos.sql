-- Give every demo listing 2-3 free-licence photos shipped with the site (public/demo/).
update public.listings set photos = case type
  when 'apt' then array['demo/apt-' || (id % 5 + 1) || '.webp', 'demo/int-' || (id % 4 + 1) || '.webp', 'demo/int-' || ((id + 1) % 4 + 1) || '.webp']
  when 'villa' then array['demo/villa-' || (id % 4 + 1) || '.webp', 'demo/villa-' || ((id + 1) % 4 + 1) || '.webp', 'demo/int-' || (id % 4 + 1) || '.webp']
  else array['demo/shop-' || (id % 3 + 1) || '.webp', 'demo/shop-' || ((id + 1) % 3 + 1) || '.webp']
end
where is_demo;
