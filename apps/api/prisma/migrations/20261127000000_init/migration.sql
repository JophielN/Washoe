-- Washoe POS — skema awal untuk PostgreSQL lokal (Prisma)
-- Diturunkan dari supabase/migrations (2026-09 s/d 2026-10) dengan perubahan:
--   * Tidak ada skema auth.* Supabase: login disimpan di profiles.password_hash
--   * customers.user_id sekarang mengacu ke profiles(id)
--   * Tanpa Row Level Security / policy / grant (akses dibatasi oleh API NestJS)

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enum
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('owner', 'admin', 'kasir', 'washer', 'customer');
create type public.payment_method as enum ('cash', 'qris', 'transfer', 'debit');
create type public.payment_status as enum ('unpaid', 'partial', 'paid', 'cancelled');
create type public.shoe_status as enum (
  'queued', 'washing', 'finishing', 'ready', 'picked_up', 'cancelled'
);
create type public.stock_movement_type as enum (
  'in', 'out', 'adjustment', 'sale', 'opname'
);
create type public.order_item_type as enum ('service', 'product');
create type public.reservation_status as enum (
  'pending', 'confirmed', 'picked_up', 'cancelled', 'completed'
);

-- ---------------------------------------------------------------------------
-- Tabel
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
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
  user_id uuid unique references public.profiles (id) on delete set null,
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
  product_kind text not null default 'sellable' check (product_kind in ('sellable', 'consumable')),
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
  -- Sama seperti versi Supabase. Catatan: karena FK "on delete set null",
  -- menghapus jasa/produk yang sudah dipakai di pesanan akan ditolak constraint ini.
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

create table public.stock_opnames (
  id uuid primary key default gen_random_uuid(),
  note text,
  status text not null default 'draft' check (status in ('draft', 'posted')),
  created_by uuid references public.profiles (id) on delete set null,
  posted_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.stock_opname_lines (
  id uuid primary key default gen_random_uuid(),
  opname_id uuid not null references public.stock_opnames (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  system_qty integer not null,
  physical_qty integer not null,
  difference integer not null,
  created_at timestamptz not null default now()
);

create table public.store_settings (
  id int primary key default 1 check (id = 1),
  store_name text not null default 'Washoe Studio',
  address text,
  phone text,
  note_footer text default 'Terima kasih telah memakai jasa Washoe.',
  open_time text default '09:00',
  close_time text default '21:00',
  tracking_enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null
);

create table public.reservations (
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
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'pending', 'paid', 'failed', 'expire', 'cancelled')),
  payment_amount numeric(12, 2),
  midtrans_order_id text,
  midtrans_transaction_id text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Index
-- ---------------------------------------------------------------------------
create index idx_orders_created_at on public.orders (created_at desc);
create index idx_orders_payment_status on public.orders (payment_status);
create index idx_orders_customer_id on public.orders (customer_id);
create index idx_shoe_items_status on public.shoe_items (status);
create index idx_stock_movements_product on public.stock_movements (product_id, created_at desc);
create index idx_reservations_status_created on public.reservations (status, created_at desc);
create index idx_reservations_phone on public.reservations (phone);
create index idx_reservations_midtrans_order on public.reservations (midtrans_order_id);

-- ---------------------------------------------------------------------------
-- Trigger updated_at
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();
create trigger trg_customers_updated_at before update on public.customers
for each row execute function public.set_updated_at();
create trigger trg_services_updated_at before update on public.services
for each row execute function public.set_updated_at();
create trigger trg_suppliers_updated_at before update on public.suppliers
for each row execute function public.set_updated_at();
create trigger trg_products_updated_at before update on public.products
for each row execute function public.set_updated_at();
create trigger trg_orders_updated_at before update on public.orders
for each row execute function public.set_updated_at();
create trigger trg_reservations_updated_at before update on public.reservations
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Penomoran
-- ---------------------------------------------------------------------------
create sequence public.order_number_seq;
create sequence public.shoe_tag_seq;

create or replace function public.next_order_number()
returns text
language plpgsql
as $$
declare
  seq bigint;
  stamp text;
begin
  seq := nextval('public.order_number_seq');
  stamp := to_char(timezone('Asia/Jakarta', now()), 'YYMM');
  return 'WS-' || stamp || '-' || lpad(seq::text, 4, '0');
end;
$$;

create or replace function public.next_shoe_tag()
returns text
language plpgsql
as $$
declare
  seq bigint;
begin
  seq := nextval('public.shoe_tag_seq');
  return lpad(seq::text, 8, '0');
end;
$$;

-- ---------------------------------------------------------------------------
-- Transaksi POS (dipanggil dari API lewat prisma.$queryRaw)
-- ---------------------------------------------------------------------------
create or replace function public.create_pos_order(payload jsonb)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_cashier_id uuid := (payload->>'cashier_id')::uuid;
  v_customer_id uuid := nullif(payload->>'customer_id', '')::uuid;
  v_notes text := nullif(payload->>'notes', '');
  v_discount numeric := coalesce((payload->>'discount_amount')::numeric, 0);
  v_payment_amount numeric := coalesce((payload->>'payment_amount')::numeric, 0);
  v_payment_method text := nullif(payload->>'payment_method', '');
  v_payment_reference text := nullif(payload->>'payment_reference', '');
  v_item jsonb;
  v_shoe jsonb;
  v_order_id uuid;
  v_order_number text;
  v_order_item_id uuid;
  v_subtotal numeric := 0;
  v_total numeric := 0;
  v_paid numeric := 0;
  v_status public.payment_status;
  v_service record;
  v_product record;
  v_qty integer;
  v_unit numeric;
  v_line numeric;
  v_new_stock integer;
  v_result jsonb;
begin
  if v_cashier_id is null then
    raise exception 'cashier_id required';
  end if;

  if jsonb_typeof(payload->'items') <> 'array' or jsonb_array_length(payload->'items') = 0 then
    raise exception 'items required';
  end if;

  for v_item in select * from jsonb_array_elements(payload->'items')
  loop
    v_qty := greatest(coalesce((v_item->>'quantity')::integer, 1), 1);
    if v_item->>'item_type' = 'service' then
      select * into v_service from services where id = (v_item->>'service_id')::uuid and is_active = true;
      if not found then raise exception 'Service not found'; end if;
      v_unit := coalesce((v_item->>'unit_price')::numeric, v_service.price);
      v_subtotal := v_subtotal + (v_unit * v_qty);
    elsif v_item->>'item_type' = 'product' then
      select * into v_product from products where id = (v_item->>'product_id')::uuid and is_active = true;
      if not found then raise exception 'Product not found'; end if;
      if v_product.stock_qty < v_qty then
        raise exception 'Stok tidak cukup untuk produk %', v_product.name;
      end if;
      v_unit := coalesce((v_item->>'unit_price')::numeric, v_product.sell_price);
      v_subtotal := v_subtotal + (v_unit * v_qty);
    else
      raise exception 'Invalid item_type';
    end if;
  end loop;

  v_total := greatest(v_subtotal - v_discount, 0);
  v_paid := least(greatest(v_payment_amount, 0), v_total);

  if v_paid <= 0 then
    v_status := 'unpaid';
  elsif v_paid < v_total then
    v_status := 'partial';
  else
    v_status := 'paid';
  end if;

  v_order_number := public.next_order_number();

  insert into orders (
    order_number, customer_id, cashier_id, subtotal, discount_amount,
    total_amount, paid_amount, payment_status, notes
  ) values (
    v_order_number, v_customer_id, v_cashier_id, v_subtotal, v_discount,
    v_total, v_paid, v_status, v_notes
  ) returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(payload->'items')
  loop
    v_qty := greatest(coalesce((v_item->>'quantity')::integer, 1), 1);

    if v_item->>'item_type' = 'service' then
      select * into v_service from services where id = (v_item->>'service_id')::uuid;
      v_unit := coalesce((v_item->>'unit_price')::numeric, v_service.price);
      v_line := v_unit * v_qty;

      insert into order_items (
        order_id, item_type, service_id, description, quantity, unit_price, line_total
      ) values (
        v_order_id, 'service', v_service.id,
        coalesce(nullif(v_item->>'description', ''), v_service.name),
        v_qty, v_unit, v_line
      ) returning id into v_order_item_id;

      if jsonb_typeof(v_item->'shoes') = 'array' then
        for v_shoe in select * from jsonb_array_elements(v_item->'shoes')
        loop
          insert into shoe_items (
            order_item_id, tag_number, brand, color, condition_notes, status
          ) values (
            v_order_item_id,
            public.next_shoe_tag(),
            nullif(v_shoe->>'brand', ''),
            nullif(v_shoe->>'color', ''),
            nullif(v_shoe->>'condition_notes', ''),
            'queued'
          );
        end loop;
      else
        for i in 1..v_qty loop
          insert into shoe_items (order_item_id, tag_number, status)
          values (v_order_item_id, public.next_shoe_tag(), 'queued');
        end loop;
      end if;

    else
      select * into v_product from products where id = (v_item->>'product_id')::uuid for update;
      v_unit := coalesce((v_item->>'unit_price')::numeric, v_product.sell_price);
      v_line := v_unit * v_qty;
      v_new_stock := v_product.stock_qty - v_qty;

      insert into order_items (
        order_id, item_type, product_id, description, quantity, unit_price, line_total
      ) values (
        v_order_id, 'product', v_product.id,
        coalesce(nullif(v_item->>'description', ''), v_product.name),
        v_qty, v_unit, v_line
      );

      update products set stock_qty = v_new_stock where id = v_product.id;

      insert into stock_movements (
        product_id, movement_type, quantity, balance_after, unit_cost,
        order_id, notes, created_by
      ) values (
        v_product.id, 'sale', -v_qty, v_new_stock, v_product.cost_price,
        v_order_id, 'Penjualan POS ' || v_order_number, v_cashier_id
      );
    end if;
  end loop;

  if v_paid > 0 then
    if v_payment_method is null then
      raise exception 'payment_method required when payment_amount > 0';
    end if;

    insert into payments (order_id, amount, method, reference_code, received_by)
    values (
      v_order_id, v_paid, v_payment_method::public.payment_method,
      v_payment_reference, v_cashier_id
    );
  end if;

  select jsonb_build_object(
    'id', o.id,
    'order_number', o.order_number,
    'payment_status', o.payment_status,
    'total_amount', o.total_amount,
    'paid_amount', o.paid_amount
  )
  into v_result
  from orders o
  where o.id = v_order_id;

  return v_result;
end;
$$;

create or replace function public.add_order_payment(
  p_order_id uuid,
  p_amount numeric,
  p_method public.payment_method,
  p_received_by uuid,
  p_reference text default null,
  p_notes text default null
)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_order orders%rowtype;
  v_paid numeric;
  v_status public.payment_status;
begin
  select * into v_order from orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if v_order.payment_status = 'cancelled' then
    raise exception 'Order cancelled';
  end if;
  if p_amount <= 0 then raise exception 'Amount must be > 0'; end if;

  v_paid := v_order.paid_amount + p_amount;
  if v_paid > v_order.total_amount then
    raise exception 'Pembayaran melebihi total';
  end if;

  if v_paid <= 0 then
    v_status := 'unpaid';
  elsif v_paid < v_order.total_amount then
    v_status := 'partial';
  else
    v_status := 'paid';
  end if;

  insert into payments (order_id, amount, method, reference_code, received_by, notes)
  values (p_order_id, p_amount, p_method, p_reference, p_received_by, p_notes);

  update orders
  set paid_amount = v_paid, payment_status = v_status
  where id = p_order_id;

  return jsonb_build_object(
    'order_id', p_order_id,
    'paid_amount', v_paid,
    'payment_status', v_status
  );
end;
$$;

create or replace function public.receive_stock(
  p_product_id uuid,
  p_quantity integer,
  p_unit_cost numeric,
  p_supplier_id uuid,
  p_created_by uuid,
  p_notes text default null
)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_product products%rowtype;
  v_new_stock integer;
begin
  if p_quantity <= 0 then raise exception 'Quantity must be > 0'; end if;

  select * into v_product from products where id = p_product_id for update;
  if not found then raise exception 'Product not found'; end if;

  v_new_stock := v_product.stock_qty + p_quantity;

  update products
  set stock_qty = v_new_stock,
      cost_price = coalesce(p_unit_cost, cost_price)
  where id = p_product_id;

  insert into stock_movements (
    product_id, movement_type, quantity, balance_after, unit_cost,
    supplier_id, notes, created_by
  ) values (
    p_product_id, 'in', p_quantity, v_new_stock, p_unit_cost,
    p_supplier_id, coalesce(p_notes, 'Barang masuk'), p_created_by
  );

  return jsonb_build_object('product_id', p_product_id, 'stock_qty', v_new_stock);
end;
$$;

create or replace function public.pickup_order(
  p_order_id uuid,
  p_user_id uuid,
  p_pay_remaining boolean default true,
  p_payment_method public.payment_method default 'cash',
  p_reference text default null
)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_order orders%rowtype;
  v_remaining numeric;
begin
  select * into v_order from orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;

  v_remaining := v_order.total_amount - v_order.paid_amount;
  if v_remaining > 0 then
    if not p_pay_remaining then
      raise exception 'Masih ada sisa pembayaran';
    end if;
    perform public.add_order_payment(
      p_order_id, v_remaining, p_payment_method, p_user_id, p_reference, 'Pelunasan pengambilan'
    );
  end if;

  update shoe_items si
  set status = 'picked_up',
      status_updated_at = now(),
      status_updated_by = p_user_id
  from order_items oi
  where oi.id = si.order_item_id
    and oi.order_id = p_order_id
    and si.status in ('ready', 'queued', 'washing', 'finishing');

  return jsonb_build_object('order_id', p_order_id, 'status', 'picked_up');
end;
$$;

create or replace function public.cancel_order(
  p_order_id uuid,
  p_user_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_order orders%rowtype;
  v_item order_items%rowtype;
  v_product products%rowtype;
  v_new_stock integer;
begin
  select * into v_order from orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if v_order.payment_status = 'cancelled' then
    raise exception 'Order already cancelled';
  end if;

  for v_item in
    select * from order_items where order_id = p_order_id and item_type = 'product'
  loop
    select * into v_product from products where id = v_item.product_id for update;
    if found then
      v_new_stock := v_product.stock_qty + v_item.quantity;
      update products set stock_qty = v_new_stock where id = v_product.id;
      insert into stock_movements (
        product_id, movement_type, quantity, balance_after, order_id, notes, created_by
      ) values (
        v_product.id, 'adjustment', v_item.quantity, v_new_stock, p_order_id,
        'Rollback pembatalan ' || v_order.order_number, p_user_id
      );
    end if;
  end loop;

  update shoe_items si
  set status = 'cancelled',
      status_updated_at = now(),
      status_updated_by = p_user_id
  from order_items oi
  where oi.id = si.order_item_id and oi.order_id = p_order_id;

  update orders
  set payment_status = 'cancelled',
      cancelled_at = now(),
      cancel_reason = coalesce(nullif(p_reason, ''), 'Dibatalkan')
  where id = p_order_id;

  return jsonb_build_object('order_id', p_order_id, 'status', 'cancelled');
end;
$$;

create or replace function public.adjust_stock(
  p_product_id uuid,
  p_quantity integer,
  p_user_id uuid,
  p_notes text default null
)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_product products%rowtype;
  v_new_stock integer;
begin
  if p_quantity = 0 then raise exception 'Quantity cannot be 0'; end if;
  select * into v_product from products where id = p_product_id for update;
  if not found then raise exception 'Product not found'; end if;

  v_new_stock := v_product.stock_qty + p_quantity;
  if v_new_stock < 0 then raise exception 'Stok tidak boleh negatif'; end if;

  update products set stock_qty = v_new_stock where id = p_product_id;
  insert into stock_movements (
    product_id, movement_type, quantity, balance_after, notes, created_by
  ) values (
    p_product_id, 'adjustment', p_quantity, v_new_stock,
    coalesce(p_notes, 'Penyesuaian stok'), p_user_id
  );

  return jsonb_build_object('product_id', p_product_id, 'stock_qty', v_new_stock);
end;
$$;

create or replace function public.consume_stock(
  p_product_id uuid,
  p_quantity integer,
  p_user_id uuid,
  p_notes text default null
)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_product products%rowtype;
  v_new_stock integer;
begin
  if p_quantity <= 0 then raise exception 'Quantity must be > 0'; end if;
  select * into v_product from products where id = p_product_id for update;
  if not found then raise exception 'Product not found'; end if;
  if v_product.product_kind <> 'consumable' then
    raise exception 'Produk bukan bahan habis pakai';
  end if;
  if v_product.stock_qty < p_quantity then
    raise exception 'Stok bahan tidak cukup';
  end if;

  v_new_stock := v_product.stock_qty - p_quantity;
  update products set stock_qty = v_new_stock where id = p_product_id;
  insert into stock_movements (
    product_id, movement_type, quantity, balance_after, notes, created_by
  ) values (
    p_product_id, 'out', -p_quantity, v_new_stock,
    coalesce(p_notes, 'Pemakaian bahan internal'), p_user_id
  );

  return jsonb_build_object('product_id', p_product_id, 'stock_qty', v_new_stock);
end;
$$;

create or replace function public.post_stock_opname(
  p_opname_id uuid,
  p_user_id uuid
)
returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_opname stock_opnames%rowtype;
  v_line stock_opname_lines%rowtype;
  v_product products%rowtype;
begin
  select * into v_opname from stock_opnames where id = p_opname_id for update;
  if not found then raise exception 'Opname not found'; end if;
  if v_opname.status = 'posted' then raise exception 'Opname already posted'; end if;

  for v_line in select * from stock_opname_lines where opname_id = p_opname_id
  loop
    if v_line.difference = 0 then continue; end if;
    select * into v_product from products where id = v_line.product_id for update;
    update products set stock_qty = v_line.physical_qty where id = v_line.product_id;
    insert into stock_movements (
      product_id, movement_type, quantity, balance_after, notes, created_by
    ) values (
      v_line.product_id, 'opname', v_line.difference, v_line.physical_qty,
      'Stock opname ' || p_opname_id::text, p_user_id
    );
  end loop;

  update stock_opnames
  set status = 'posted', posted_at = now()
  where id = p_opname_id;

  return jsonb_build_object('opname_id', p_opname_id, 'status', 'posted');
end;
$$;

create or replace function public.link_customer_account(
  p_user_id uuid,
  p_full_name text,
  p_phone text
)
returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_phone text := trim(p_phone);
  v_name text := trim(p_full_name);
  v_id uuid;
begin
  if v_phone is null or v_phone = '' then
    raise exception 'phone is required';
  end if;
  if v_name is null or v_name = '' then
    raise exception 'full_name is required';
  end if;

  select id into v_id from public.customers where phone = v_phone limit 1;

  if v_id is not null then
    update public.customers
    set user_id = p_user_id,
        full_name = coalesce(nullif(v_name, ''), full_name)
    where id = v_id
      and (user_id is null or user_id = p_user_id);
    return v_id;
  end if;

  select id into v_id from public.customers where user_id = p_user_id limit 1;

  if v_id is not null then
    update public.customers
    set phone = v_phone, full_name = v_name
    where id = v_id;
    return v_id;
  end if;

  insert into public.customers (phone, full_name, user_id, notes)
  values (v_phone, v_name, p_user_id, 'Dari daftar akun online')
  returning id into v_id;

  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Data awal: pengaturan toko + katalog jasa Washoe
-- ---------------------------------------------------------------------------
insert into public.store_settings (id, store_name, address, phone, note_footer)
values (
  1,
  'Washoe — Cuci Sepatu Malang',
  'Malang Raya · Free pick-up: Tidar, Dieng, Sigura-Gura, Araya, Gadang',
  '+6289503312319',
  'Terima kasih sudah cuci di Washoe. FREE ONGKIR area Malang Raya · Pick Up · IG @washoe.idn · WA +6289503312319'
);

insert into public.services (name, description, price, estimated_minutes, is_active) values
  ('Standard Clean', '2–3 hari · Upper, Midsole, Outsole', 30000, 4320, true),
  ('Deep Clean', '3 hari · Upper, Midsole, Outsole, Inside', 35000, 4320, true),
  ('Express Clean', '1 hari · Upper, Midsole, Outsole, Inside', 50000, 1440, true);
