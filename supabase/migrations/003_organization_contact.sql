-- Datos del taller para PDF y WhatsApp
alter table public.organizations
  add column if not exists nit text default '',
  add column if not exists phone text default '',
  add column if not exists whatsapp text default '',
  add column if not exists address text default '';
