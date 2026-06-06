-- Semana 2 — Recepción blindada (columnas explícitas, no JSON)

create table if not exists public.reception_checklists (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  order_id uuid not null unique references public.repair_orders (id) on delete cascade,
  screen_condition text check (screen_condition in ('perfecta', 'rayada', 'rota')),
  frame_condition text check (frame_condition in ('perfecto', 'golpeado', 'roto')),
  back_condition text check (back_condition in ('perfecta', 'rayada', 'rota')),
  buttons_ok boolean not null default false,
  cameras_ok boolean not null default false,
  speaker_ok boolean not null default false,
  microphone_ok boolean not null default false,
  face_id_ok boolean not null default false,
  fingerprint_ok boolean not null default false,
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists reception_checklists_order_id_idx on public.reception_checklists (order_id);

alter table public.repair_orders
  add column if not exists reception_completed_at timestamptz;

alter table public.repair_orders
  add column if not exists accessories text default '';

alter table public.repair_orders
  add column if not exists device_type text default 'celular';

alter table public.repair_orders
  add column if not exists pattern_code text default '';

alter table public.repair_orders
  add column if not exists pin_code text default '';

alter table public.reception_checklists enable row level security;

create policy "reception_checklists_all_same_org" on public.reception_checklists for all
  using (organization_id = public.current_organization_id())
  with check (organization_id = public.current_organization_id());

drop trigger if exists reception_checklists_updated_at on public.reception_checklists;
create trigger reception_checklists_updated_at
  before update on public.reception_checklists
  for each row execute function public.set_updated_at();
