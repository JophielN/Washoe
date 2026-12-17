-- 1. Alamat pelanggan (dipakai isi otomatis form reservasi)
alter table public.customers
  add column address text,
  add column area text;

update public.customers c
set address = r.address, area = r.area
from (
  select distinct on (customer_id) customer_id, address, area
  from public.reservations
  where customer_id is not null and nullif(trim(address), '') is not null
  order by customer_id, created_at desc
) r
where r.customer_id = c.id;

-- 2. Penugasan washer per pasang sepatu
alter table public.shoe_items
  add column assigned_to uuid references public.profiles (id) on delete set null,
  add column assigned_at timestamptz;

create index idx_shoe_items_assigned_to on public.shoe_items (assigned_to, status);

-- 3. Pesanan yang berasal dari reservasi pickup
alter table public.orders
  add column reservation_id uuid unique references public.reservations (id) on delete set null;

-- 4. Riwayat status, sumber data untuk feed lacak order
create table public.status_logs (
  id uuid primary key default gen_random_uuid(),
  shoe_item_id uuid references public.shoe_items (id) on delete cascade,
  reservation_id uuid references public.reservations (id) on delete cascade,
  status text not null,
  changed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint status_logs_one_subject check (num_nonnulls(shoe_item_id, reservation_id) = 1)
);

create index idx_status_logs_shoe on public.status_logs (shoe_item_id, created_at);
create index idx_status_logs_reservation on public.status_logs (reservation_id, created_at);

create or replace function public.log_shoe_status()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into status_logs (shoe_item_id, status, changed_by)
    values (new.id, new.status::text, new.status_updated_by);
  end if;
  return null;
end;
$$;

create trigger trg_shoe_items_status_log
after insert or update of status on public.shoe_items
for each row execute function public.log_shoe_status();

create or replace function public.log_reservation_status()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into status_logs (reservation_id, status)
    values (new.id, new.status::text);
  end if;
  return null;
end;
$$;

create trigger trg_reservations_status_log
after insert or update of status on public.reservations
for each row execute function public.log_reservation_status();

-- Isi riwayat data lama dari waktu yang tercatat
insert into public.status_logs (shoe_item_id, status, created_at)
select id, 'queued', created_at from public.shoe_items;

insert into public.status_logs (shoe_item_id, status, changed_by, created_at)
select id, 'washing', accepted_by, accepted_at
from public.shoe_items
where accepted_at is not null and status not in ('queued', 'washing');

insert into public.status_logs (shoe_item_id, status, changed_by, created_at)
select id, status::text, status_updated_by, status_updated_at
from public.shoe_items
where status <> 'queued';

insert into public.status_logs (reservation_id, status, created_at)
select id, 'pending', created_at from public.reservations;

insert into public.status_logs (reservation_id, status, created_at)
select id, status::text, updated_at from public.reservations
where status <> 'pending';

-- 5. Pengeluaran toko (laporan keuntungan)
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  expense_date date not null default (timezone('Asia/Jakarta', now()))::date,
  category text not null,
  description text not null,
  amount numeric(12, 2) not null check (amount > 0),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_expenses_date on public.expenses (expense_date desc);

create trigger trg_expenses_updated_at before update on public.expenses
for each row execute function public.set_updated_at();
