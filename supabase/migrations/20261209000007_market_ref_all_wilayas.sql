-- Reference prices for every wilaya: national average per type/deal where no local value exists yet.
insert into public.market_ref (wilaya, type, deal, price_m2)
select w.name, a.type, a.deal, round(a.avg_m2)
from (values ('Adrar'),('Chlef'),('Laghouat'),('Oum El Bouaghi'),('Batna'),('Béjaïa'),('Biskra'),('Béchar'),('Blida'),('Bouira'),('Tamanrasset'),('Tébessa'),('Tlemcen'),('Tiaret'),('Tizi Ouzou'),('Alger'),('Djelfa'),('Jijel'),('Sétif'),('Saïda'),('Skikda'),('Sidi Bel Abbès'),('Annaba'),('Guelma'),('Constantine'),('Médéa'),('Mostaganem'),('M''Sila'),('Mascara'),('Ouargla'),('Oran'),('El Bayadh'),('Illizi'),('Bordj Bou Arreridj'),('Boumerdès'),('El Tarf'),('Tindouf'),('Tissemsilt'),('El Oued'),('Khenchela'),('Souk Ahras'),('Tipaza'),('Mila'),('Aïn Defla'),('Naâma'),('Aïn Témouchent'),('Ghardaïa'),('Relizane'),('Timimoun'),('Bordj Badji Mokhtar'),('Ouled Djellal'),('Béni Abbès'),('In Salah'),('In Guezzam'),('Touggourt'),('Djanet'),('El Meghaier'),('El Menia')) as w(name)
cross join (select type, deal, avg(price_m2) avg_m2 from public.market_ref group by type, deal) a
on conflict (wilaya, type, deal) do nothing;
