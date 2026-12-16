-- Teks bawaan tidak lagi memakai titik tengah sebagai pemisah,
-- dan gratis ongkir hanya berlaku di 5 daerah.
update public.store_settings
set note_footer = replace(
  note_footer,
  'FREE ONGKIR area Malang Raya · Pick Up',
  'FREE ONGKIR Tidar, Dieng, Sigura-Gura, Araya, Gadang'
)
where note_footer like '%FREE ONGKIR area Malang Raya · Pick Up%';

update public.store_settings
set address = replace(address, ' · ', ', '),
    note_footer = replace(note_footer, ' · ', ', ')
where address like '% · %' or note_footer like '% · %';

update public.services
set description = replace(description, ' · ', ', ')
where description like '% · %';
