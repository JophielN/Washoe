-- P1: cancel order, stock adjust/opname/consumables

alter table public.products
  add column if not exists product_kind text not null default 'sellable'
    check (product_kind in ('sellable', 'consumable'));

create table if not exists public.stock_opnames (
  id uuid primary key default gen_random_uuid(),
  note text,
  status text not null default 'draft' check (status in ('draft', 'posted')),
  created_by uuid references public.profiles (id) on delete set null,
  posted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.stock_opname_lines (
  id uuid primary key default gen_random_uuid(),
  opname_id uuid not null references public.stock_opnames (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  system_qty integer not null,
  physical_qty integer not null,
  difference integer not null,
  created_at timestamptz not null default now()
);

alter table public.stock_opnames enable row level security;
alter table public.stock_opname_lines enable row level security;

create policy "Authenticated can read stock_opnames"
on public.stock_opnames for select to authenticated using (true);

create policy "Authenticated can read stock_opname_lines"
on public.stock_opname_lines for select to authenticated using (true);

create or replace function public.cancel_order(
  p_order_id uuid,
  p_user_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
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
security definer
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
security definer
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
security definer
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

grant execute on function public.cancel_order(uuid, uuid, text) to service_role;
grant execute on function public.adjust_stock(uuid, integer, uuid, text) to service_role;
grant execute on function public.consume_stock(uuid, integer, uuid, text) to service_role;
grant execute on function public.post_stock_opname(uuid, uuid) to service_role;
