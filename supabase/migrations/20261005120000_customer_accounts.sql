-- Customer accounts: role + link auth.users → customers

alter type public.user_role add value if not exists 'customer';

alter table public.customers
  add column if not exists user_id uuid unique references auth.users (id) on delete set null;

create index if not exists idx_customers_user_id
  on public.customers (user_id)
  where user_id is not null;

-- Public signup always creates customer profiles.
-- Staff roles are set afterwards via service-role upsert (seed / admin UI).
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
    'customer'::public.user_role
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(excluded.full_name, public.profiles.full_name);
  return new;
end;
$$;

-- Link or create a customers row for a registered auth user (by phone).
create or replace function public.link_customer_account(
  p_user_id uuid,
  p_full_name text,
  p_phone text
)
returns uuid
language plpgsql
security definer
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

  -- Prefer existing row with this phone
  select id into v_id
  from public.customers
  where phone = v_phone
  limit 1;

  if v_id is not null then
    update public.customers
    set user_id = p_user_id,
        full_name = coalesce(nullif(v_name, ''), full_name),
        updated_at = now()
    where id = v_id
      and (user_id is null or user_id = p_user_id);
    return v_id;
  end if;

  -- Or reuse row already linked to this user
  select id into v_id
  from public.customers
  where user_id = p_user_id
  limit 1;

  if v_id is not null then
    update public.customers
    set phone = v_phone,
        full_name = v_name,
        updated_at = now()
    where id = v_id;
    return v_id;
  end if;

  insert into public.customers (phone, full_name, user_id, notes)
  values (v_phone, v_name, p_user_id, 'Dari daftar akun online')
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.link_customer_account(uuid, text, text) from public;
grant execute on function public.link_customer_account(uuid, text, text) to service_role;
