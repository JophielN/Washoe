-- POS helpers: numeric tags, order numbers, atomic checkout & stock in

create sequence if not exists public.order_number_seq;
create sequence if not exists public.shoe_tag_seq;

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
  -- Numeric tag only (8+ digits), unique via sequence
  return lpad(seq::text, 8, '0');
end;
$$;

create or replace function public.create_pos_order(payload jsonb)
returns jsonb
language plpgsql
security definer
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

  -- Validate & compute subtotal first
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
        -- default one shoe pair per service qty unit when shoes omitted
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
      v_order_id,
      v_paid,
      v_payment_method::public.payment_method,
      v_payment_reference,
      v_cashier_id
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
security definer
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

  return jsonb_build_object(
    'product_id', p_product_id,
    'stock_qty', v_new_stock
  );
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
security definer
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

grant execute on function public.create_pos_order(jsonb) to service_role;
grant execute on function public.add_order_payment(uuid, numeric, public.payment_method, uuid, text, text) to service_role;
grant execute on function public.receive_stock(uuid, integer, numeric, uuid, uuid, text) to service_role;
grant execute on function public.pickup_order(uuid, uuid, boolean, public.payment_method, text) to service_role;
grant execute on function public.next_order_number() to service_role;
grant execute on function public.next_shoe_tag() to service_role;
