-- Stasiun kamera (FaceDetection): catat siapa yang menerima dan menyelesaikan tiap pasang sepatu.
-- Semua kolom boleh kosong, jadi order lama dan alur POS yang sudah ada tidak berubah.
alter table public.shoe_items
  add column accepted_by uuid references public.profiles (id) on delete set null,
  add column accepted_at timestamptz,
  add column finished_by uuid references public.profiles (id) on delete set null,
  add column finished_at timestamptz;

create index idx_shoe_items_finished_by on public.shoe_items (finished_by, finished_at);
