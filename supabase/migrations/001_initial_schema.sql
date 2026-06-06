-- ReparaTech PRO — schema inicial (multiempresa)
-- Ejecutar en Supabase SQL Editor o: supabase db push

-- Extensiones
create extension if not exists "pgcrypto";

-- Organizaciones (talleres)
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  plan text not null default 'pro' check (plan in ('basic', 'pro', 'workshop', 'network')),
  created_at timestamptz not null default now()
);

-- Perfiles (1:1 con auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null default '',
  email text not null default '',
  role text not null default 'owner' check (role in ('owner', 'reception', 'tech', 'viewer')),
  created_at timestamptz not null default now()
);

create index if not exists profiles_organization_id_idx on public.profiles (organization_id);

-- Clientes
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  document text default '',
  phone text not null default '',
  phone_normalized text generated always as (regexp_replace(coalesce(phone, ''), '\D', '', 'g')) stored,
  email text default '',
  address text default '',
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists customers_org_phone_idx on public.customers (organization_id, phone_normalized);
create index if not exists customers_org_document_idx on public.customers (organization_id, document);
create index if not exists customers_org_name_idx on public.customers (organization_id, name);

-- Equipos
create table if not exists public.devices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete cascade,
  brand text not null default '',
  model text not null default '',
  imei text default '',
  serial text default '',
  device_type text not null default 'celular' check (device_type in ('celular', 'tablet', 'pc', 'otros')),
  created_at timestamptz not null default now()
);

create index if not exists devices_customer_id_idx on public.devices (customer_id);

-- Órdenes de reparación
create table if not exists public.repair_orders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete restrict,
  device_id uuid references public.devices (id) on delete set null,
  order_number text not null,
  status text not null default 'recepcion' check (status in (
    'recepcion', 'diagnostico', 'esperando_aprobacion', 'esperando_repuesto',
    'en_reparacion', 'control_calidad', 'listo', 'entregado'
  )),
  failure_reported text default '',
  repair_description text default '',
  physical_state text default '',
  observations text default '',
  estimated_cost numeric(12, 2) default 0,
  deposit numeric(12, 2) default 0,
  payment_method text default 'efectivo',
  reception_checklist jsonb default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at timestamptz,
  unique (organization_id, order_number)
);

create index if not exists repair_orders_customer_id_idx on public.repair_orders (customer_id);
create index if not exists repair_orders_org_status_idx on public.repair_orders (organization_id, status);

-- Auditoría
create table if not exists public.order_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  order_id uuid not null references public.repair_orders (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  event_type text not null,
  description text default '',
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists order_events_order_id_idx on public.order_events (order_id, created_at desc);

-- Fotos
create table if not exists public.order_photos (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  order_id uuid not null references public.repair_orders (id) on delete cascade,
  photo_type text not null check (photo_type in (
    'front', 'back', 'left', 'right', 'damage', 'accessory', 'imei'
  )),
  storage_path text not null,
  created_at timestamptz not null default now()
);

-- Firmas
create table if not exists public.signatures (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  order_id uuid not null references public.repair_orders (id) on delete cascade,
  storage_path text not null,
  signed_at timestamptz not null default now(),
  signer_name text default '',
  metadata jsonb default '{}'::jsonb
);

-- Trigger updated_at customers
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists customers_updated_at on public.customers;
create trigger customers_updated_at
  before update on public.customers
  for each row execute function public.set_updated_at();

drop trigger if exists repair_orders_updated_at on public.repair_orders;
create trigger repair_orders_updated_at
  before update on public.repair_orders
  for each row execute function public.set_updated_at();

-- RLS
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.devices enable row level security;
alter table public.repair_orders enable row level security;
alter table public.order_events enable row level security;
alter table public.order_photos enable row level security;
alter table public.signatures enable row level security;

create or replace function public.current_organization_id()
returns uuid language sql stable security definer set search_path = public as $$
  select organization_id from public.profiles where id = auth.uid() limit 1;
$$;

-- Profiles: ver solo el propio perfil y compañeros de la misma org
create policy "profiles_select_same_org" on public.profiles for select
  using (organization_id = public.current_organization_id());

create policy "profiles_update_self" on public.profiles for update
  using (id = auth.uid());

-- Organizations: ver solo la propia
create policy "organizations_select_own" on public.organizations for select
  using (id = public.current_organization_id());

-- Customers
create policy "customers_all_same_org" on public.customers for all
  using (organization_id = public.current_organization_id())
  with check (organization_id = public.current_organization_id());

-- Devices
create policy "devices_all_same_org" on public.devices for all
  using (organization_id = public.current_organization_id())
  with check (organization_id = public.current_organization_id());

-- Repair orders
create policy "repair_orders_all_same_org" on public.repair_orders for all
  using (organization_id = public.current_organization_id())
  with check (organization_id = public.current_organization_id());

-- Order events
create policy "order_events_all_same_org" on public.order_events for all
  using (organization_id = public.current_organization_id())
  with check (organization_id = public.current_organization_id());

-- Photos & signatures
create policy "order_photos_all_same_org" on public.order_photos for all
  using (organization_id = public.current_organization_id())
  with check (organization_id = public.current_organization_id());

create policy "signatures_all_same_org" on public.signatures for all
  using (organization_id = public.current_organization_id())
  with check (organization_id = public.current_organization_id());

-- Registro: crear org + perfil tras signup (ejecutar como función security definer)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  org_id uuid;
  org_name text;
begin
  org_name := coalesce(new.raw_user_meta_data->>'organization_name', 'Mi taller');
  insert into public.organizations (name, plan) values (org_name, 'pro') returning id into org_id;
  insert into public.profiles (id, organization_id, name, email, role)
  values (
    new.id,
    org_id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email,
    'owner'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Storage bucket (crear en dashboard o API): order-photos, políticas por organization_id en path
