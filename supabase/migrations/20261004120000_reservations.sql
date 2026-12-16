-- Customer self-service reservations (public booking site)

do $$ begin
  create type public.reservation_status as enum (
    'pending',
    'confirmed',
    'picked_up',
    'cancelled',
    'completed'
  );
exception
  when duplicate_object then null;
end $$;

create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  customer_name text not null,
  phone text not null,
  area text,
  address text,
  service_id uuid references public.services (id) on delete set null,
  service_name text not null,
  service_price numeric(12, 2) not null check (service_price >= 0),
  preferred_date date,
  preferred_slot text,
  shoe_count integer not null default 1 check (shoe_count > 0 and shoe_count <= 20),
  notes text,
  status public.reservation_status not null default 'pending',
  customer_id uuid references public.customers (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reservations_status_created
  on public.reservations (status, created_at desc);

create index if not exists idx_reservations_phone
  on public.reservations (phone);

create or replace function public.set_reservations_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_reservations_updated_at on public.reservations;
create trigger trg_reservations_updated_at
before update on public.reservations
for each row execute function public.set_reservations_updated_at();

alter table public.reservations enable row level security;

create policy "Authenticated can read reservations"
on public.reservations for select to authenticated using (true);
