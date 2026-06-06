-- Sprint 5: Diagnóstico técnico + presupuesto + portal de aprobación del cliente
-- Añade el flujo: RECIBIDO → DIAGNÓSTICO → ESPERANDO APROBACIÓN → REPARACIÓN → CONTROL CALIDAD → LISTO → ENTREGADO

alter table public.repair_orders
  add column if not exists diagnosis_technician text,
  add column if not exists diagnosis_components jsonb default '[]'::jsonb,
  add column if not exists diagnosis_notes text,
  add column if not exists diagnosis_budget jsonb default '[]'::jsonb,
  add column if not exists diagnosis_total numeric default 0,
  add column if not exists diagnosis_sent_at timestamptz,
  add column if not exists share_token text,
  add column if not exists approval_status text default 'borrador',
  add column if not exists approval_decided_at timestamptz,
  add column if not exists rejection_reason text;

-- Token único para el portal público del cliente (/s/<token>)
create unique index if not exists repair_orders_share_token_key
  on public.repair_orders (share_token)
  where share_token is not null;

-- Portal público: cualquiera con el token puede LEER esa orden (solo si tiene token)
drop policy if exists "public_read_by_share_token" on public.repair_orders;
create policy "public_read_by_share_token"
  on public.repair_orders
  for select
  to anon
  using (share_token is not null);

-- Portal público: el cliente puede aprobar/rechazar (update acotado a órdenes con token enviado)
drop policy if exists "public_approve_by_share_token" on public.repair_orders;
create policy "public_approve_by_share_token"
  on public.repair_orders
  for update
  to anon
  using (share_token is not null and approval_status in ('enviado', 'aprobado', 'rechazado'))
  with check (share_token is not null);
