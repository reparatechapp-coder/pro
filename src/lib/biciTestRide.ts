import type { RepairOrder } from '../types/database';
import { activeVariant } from '../profiles/catalog';
import { tallerVehiculosProfile } from '../profiles/tallerVehiculos';

export interface BiciTestRideSnapshot {
  pendingCount: number;
  value: number;
  orderIds: string[];
}

const BICI_HINT = /mtb|ruta|urbana|bicicleta|e-bike|infantil/i;

export function isBiciOrder(order: Pick<RepairOrder, 'device_type'>): boolean {
  const dt = String(order.device_type ?? '');
  if (BICI_HINT.test(dt)) return true;
  const variant = activeVariant(tallerVehiculosProfile, dt);
  return variant?.id === 'bici';
}

/** Al guardar diagnóstico en bicicletas — QC test ride obligatorio antes de entrega. */
export function applyBiciDiagnosisSideEffects(order: RepairOrder): Partial<RepairOrder> {
  if (!isBiciOrder(order)) return {};
  return { test_ride_required: true };
}

export function buildBiciTestRideSnapshot(orders: RepairOrder[]): BiciTestRideSnapshot {
  const active = orders.filter(
    (o) =>
      isBiciOrder(o) &&
      o.status !== 'entregado' &&
      o.test_ride_required === true &&
      !o.test_ride_completed_at,
  );
  const value = active.reduce((s, o) => s + (o.diagnosis_total ?? o.estimated_cost ?? 0), 0);
  return {
    pendingCount: active.length,
    value,
    orderIds: active.map((o) => o.id),
  };
}
