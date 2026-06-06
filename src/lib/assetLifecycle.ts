import type { AssetLifecycleStatus } from '../types/asset';
import type { Device, RepairOrder } from '../types/database';

const OPEN_STATUSES = new Set([
  'recepcion_incompleta',
  'recepcion',
  'diagnostico',
  'esperando_aprobacion',
  'esperando_repuesto',
  'en_reparacion',
  'control_calidad',
  'listo',
]);

export function effectiveLifecycleStatus(
  device: Device,
  orders: RepairOrder[],
): AssetLifecycleStatus {
  const stored = device.lifecycle_status;
  if (stored === 'retired' || stored === 'disposed') return stored;

  const open = orders.find((o) => o.device_id === device.id && OPEN_STATUSES.has(o.status));
  if (open) return 'in_service';

  if (stored === 'warranty') return 'warranty';
  if (device.warranty_until) {
    const until = new Date(device.warranty_until);
    if (!Number.isNaN(until.getTime()) && until >= new Date()) return 'warranty';
  }
  return stored ?? 'active';
}

export function deviceDisplayId(device: Device): string {
  const tag = (device.asset_tag ?? '').trim();
  if (tag) return tag;
  const imei = (device.imei ?? '').trim();
  if (imei) return imei;
  const serial = (device.serial ?? '').trim();
  if (serial) return serial;
  return `${device.brand} ${device.model}`.trim() || device.id.slice(0, 8);
}
