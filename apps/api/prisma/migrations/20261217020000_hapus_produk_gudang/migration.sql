-- Washoe hanya menjual jasa cuci sepatu: tabel produk, pemasok, dan stok dihapus.
-- Baris pesanan lama yang berisi produk tetap ada (nama dan harganya tersimpan di
-- order_items), hanya tautan ke tabel produknya yang hilang.

do $$
declare
  f regprocedure;
begin
  for f in
    select p.oid::regprocedure
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('receive_stock', 'adjust_stock', 'consume_stock', 'post_stock_opname')
  loop
    execute format('drop function %s', f);
  end loop;
end;
$$;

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
  v_qty integer;
  v_unit numeric;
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
    select * into v_service from services where id = (v_item->>'service_id')::uuid and is_active = true;
    if not found then raise exception 'Service not found'; end if;
    v_unit := coalesce((v_item->>'unit_price')::numeric, v_service.price);
    v_subtotal := v_subtotal + (v_unit * v_qty);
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
    select * into v_service from services where id = (v_item->>'service_id')::uuid;
    v_unit := coalesce((v_item->>'unit_price')::numeric, v_service.price);

    insert into order_items (
      order_id, service_id, description, quantity, unit_price, line_total
    ) values (
      v_order_id, v_service.id,
      coalesce(nullif(v_item->>'description', ''), v_service.name),
      v_qty, v_unit, v_unit * v_qty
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
begin
  select * into v_order from orders where id = p_order_id for update;
  if not found then raise exception 'Order not found'; end if;
  if v_order.payment_status = 'cancelled' then
    raise exception 'Order already cancelled';
  end if;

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

-- Kolom dihapus bersama CHECK yang memakainya.
alter table public.order_items
  drop column item_type cascade,
  drop column product_id cascade;

drop table public.stock_opname_lines;
drop table public.stock_opnames;
drop table public.stock_movements;
drop table public.products;
drop table public.product_categories;
drop table public.suppliers;

drop type public.stock_movement_type;
drop type public.order_item_type;
