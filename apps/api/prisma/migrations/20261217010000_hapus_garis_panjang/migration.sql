-- Teks tersimpan tidak lagi memakai garis panjang sebagai pemisah.
update public.store_settings
set store_name = replace(replace(store_name, ' — ', ', '), '—', '-'),
    address = replace(replace(address, ' — ', ', '), '—', '-'),
    note_footer = replace(replace(note_footer, ' — ', ', '), '—', '-')
where concat(store_name, address, note_footer) like '%—%';

update public.services
set name = replace(name, '—', '-'),
    description = replace(replace(replace(description, ' — ', ', '), '—', '-'), '–', '-')
where concat(name, description) ~ '[—–]';

update public.products
set name = replace(name, '—', '-')
where name like '%—%';
