-- Semana 4 — Validación piloto: taller, tiempos, feedback

alter table public.organizations
  add column if not exists email text default '',
  add column if not exists default_warranty_days integer default 30,
  add column if not exists pdf_clauses text default '',
  add column if not exists workshop_signature_path text default '';

alter table public.repair_orders
  add column if not exists reception_started_at timestamptz,
  add column if not exists reception_finished_at timestamptz,
  add column if not exists reception_duration_seconds integer,
  add column if not exists feedback_rating integer check (feedback_rating between 1 and 5),
  add column if not exists feedback_comment text default '';
