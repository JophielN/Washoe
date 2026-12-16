-- Washoe POS core schema (MVP / P0)
-- Roles: owner, admin, kasir, washer

create extension if not exists "pgcrypto";

create type public.user_role as enum ('owner', 'admin', 'kasir', 'washer');
create type public.payment_method as enum ('cash', 'qris', 'transfer', 'debit');
create type public.payment_status as enum ('unpaid', 'partial', 'paid', 'cancelled');
create type public.shoe_status as enum (
  'queued',
  'washing',
  'finishing',
  'ready',
  'picked_up',
  'cancelled'
);
create type public.stock_movement_type as enum (
  'in',
  'out',
  'adjustment',
  'sale',
  'opname'
);
create type public.order_item_type as enum ('service', 'product');

-- Profiles (linked to Supabase Auth)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role public.user_role not null default 'kasir',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  phone text not null unique,
  full_name text not null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price numeric(12, 2) not null check (price >= 0),
  estimated_minutes integer check (estimated_minutes is null or estimated_minutes > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  created_at timestamptz not null default now()
);

create table public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_name text,
  phone text,
  email text,
  address text,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.product_categories (id) on delete set null,
  sku text not null unique,
  barcode text unique,
  name text not null,
  description text,
  sell_price numeric(12, 2) not null check (sell_price >= 0),
  cost_price numeric(12, 2) not null default 0 check (cost_price >= 0),
  stock_qty integer not null default 0,
  min_stock_qty integer not null default 0 check (min_stock_qty >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid references public.customers (id) on delete set null,
  cashier_id uuid references public.profiles (id) on delete set null,
  subtotal numeric(12, 2) not null default 0 check (subtotal >= 0),
  discount_amount numeric(12, 2) not null default 0 check (discount_amount >= 0),
  total_amount numeric(12, 2) not null default 0 check (total_amount >= 0),
  paid_amount numeric(12, 2) not null default 0 check (paid_amount >= 0),
  payment_status public.payment_status not null default 'unpaid',
  notes text,
  cancelled_at timestamptz,
  cancel_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  item_type public.order_item_type not null,
  service_id uuid references public.services (id) on delete set null,
  product_id uuid references public.products (id) on delete set null,
  description text not null,
  quantity integer not null default 1 check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  line_total numeric(12, 2) not null check (line_total >= 0),
  created_at timestamptz not null default now(),
  constraint order_items_ref_check check (
    (item_type = 'service' and service_id is not null and product_id is null)
    or (item_type = 'product' and product_id is not null and service_id is null)
  )
);

create table public.shoe_items (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null references public.order_items (id) on delete cascade,
  tag_number text not null unique,
  brand text,
  color text,
  condition_notes text,
  photo_url text,
  status public.shoe_status not null default 'queued',
  status_updated_at timestamptz not null default now(),
  status_updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  method public.payment_method not null,
  reference_code text,
  received_by uuid references public.profiles (id) on delete set null,
  paid_at timestamptz not null default now(),
  notes text,
  created_at timestamptz not null default now()
);

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete restrict,
  movement_type public.stock_movement_type not null,
  quantity integer not null,
  balance_after integer not null,
  unit_cost numeric(12, 2),
  supplier_id uuid references public.suppliers (id) on delete set null,
  order_id uuid references public.orders (id) on delete set null,
  notes text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index idx_customers_phone on public.customers (phone);
create index idx_products_sku on public.products (sku);
create index idx_products_barcode on public.products (barcode);
create index idx_orders_created_at on public.orders (created_at desc);
create index idx_orders_payment_status on public.orders (payment_status);
create index idx_shoe_items_tag on public.shoe_items (tag_number);
create index idx_shoe_items_status on public.shoe_items (status);
create index idx_stock_movements_product on public.stock_movements (product_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger trg_customers_updated_at
before update on public.customers
for each row execute function public.set_updated_at();

create trigger trg_services_updated_at
before update on public.services
for each row execute function public.set_updated_at();

create trigger trg_suppliers_updated_at
before update on public.suppliers
for each row execute function public.set_updated_at();

create trigger trg_products_updated_at
before update on public.products
for each row execute function public.set_updated_at();

create trigger trg_orders_updated_at
before update on public.orders
for each row execute function public.set_updated_at();

-- Auto-create profile when auth user is created (role default: kasir)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    coalesce((new.raw_user_meta_data ->> 'role')::public.user_role, 'kasir')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.services enable row level security;
alter table public.product_categories enable row level security;
alter table public.suppliers enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.shoe_items enable row level security;
alter table public.payments enable row level security;
alter table public.stock_movements enable row level security;

-- Authenticated staff can read; writes go through NestJS service role for now.
create policy "Authenticated can read profiles"
on public.profiles for select to authenticated using (true);

create policy "Users can update own profile password metadata fields"
on public.profiles for update to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

create policy "Authenticated can read customers"
on public.customers for select to authenticated using (true);

create policy "Authenticated can read services"
on public.services for select to authenticated using (true);

create policy "Authenticated can read product_categories"
on public.product_categories for select to authenticated using (true);

create policy "Authenticated can read suppliers"
on public.suppliers for select to authenticated using (true);

create policy "Authenticated can read products"
on public.products for select to authenticated using (true);

create policy "Authenticated can read orders"
on public.orders for select to authenticated using (true);

create policy "Authenticated can read order_items"
on public.order_items for select to authenticated using (true);

create policy "Authenticated can read shoe_items"
on public.shoe_items for select to authenticated using (true);

create policy "Authenticated can read payments"
on public.payments for select to authenticated using (true);

create policy "Authenticated can read stock_movements"
on public.stock_movements for select to authenticated using (true);
