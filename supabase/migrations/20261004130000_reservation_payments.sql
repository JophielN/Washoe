-- Midtrans payment fields on reservations

alter table public.reservations
  add column if not exists payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'pending', 'paid', 'failed', 'expire', 'cancelled')),
  add column if not exists payment_amount numeric(12, 2),
  add column if not exists midtrans_order_id text,
  add column if not exists midtrans_transaction_id text,
  add column if not exists paid_at timestamptz;

create index if not exists idx_reservations_midtrans_order
  on public.reservations (midtrans_order_id);
