-- Más datos de identidad del equipo en la orden

alter table public.repair_orders
  add column if not exists device_brand text default '',
  add column if not exists device_model text default '',
  add column if not exists device_imei text default '',
  add column if not exists device_serial text default '',
  add column if not exists device_color text default '',
  add column if not exists device_storage text default '',
  add column if not exists device_powers_on boolean default true;
