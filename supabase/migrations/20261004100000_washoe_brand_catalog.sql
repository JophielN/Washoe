-- Align store defaults with Washoe.idn brand (Malang)
update public.store_settings
set
  store_name = 'Washoe — Cuci Sepatu Malang',
  address = coalesce(nullif(address, ''), 'Malang Raya · Free pick-up: Tidar, Dieng, Sigura-Gura, Araya, Gadang'),
  phone = coalesce(nullif(phone, ''), '+6289503312319'),
  note_footer = 'Terima kasih sudah cuci di Washoe. FREE ONGKIR area Malang Raya · Pick Up · IG @washoe.idn · WA +6289503312319',
  updated_at = now()
where id = 1;

-- Seed Washoe pricelist services if table is empty
insert into public.services (name, description, price, estimated_minutes, is_active)
select * from (
  values
    ('Standard Clean', '2–3 hari · Upper, Midsole, Outsole', 30000::numeric, 4320, true),
    ('Deep Clean', '3 hari · Upper, Midsole, Outsole, Inside', 35000::numeric, 4320, true),
    ('Express Clean', '1 hari · Upper, Midsole, Outsole, Inside', 50000::numeric, 1440, true)
) as v(name, description, price, estimated_minutes, is_active)
where not exists (select 1 from public.services limit 1);
