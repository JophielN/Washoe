-- Store settings (single-row config)

create table if not exists public.store_settings (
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

insert into public.store_settings (id)
values (1)
on conflict (id) do nothing;

alter table public.store_settings enable row level security;

create policy "Authenticated can read store_settings"
on public.store_settings for select to authenticated using (true);
