import type { RepairOrder } from '../types/database';
import { activeVariant } from '../profiles/catalog';
import { tallerVehiculosProfile } from '../profiles/tallerVehiculos';

export interface CarRoadTestSnapshot {
  pendingCount: number;
  value: number;
  orderIds: string[];
}

const CAR_HINT = /automóvil|automovil|camioneta|pickup|taxi|van|suv/i;
const MOTO_HINT = /moto|scooter|enduro|cross/i;

export function isCarroOrder(order: Pick<RepairOrder, 'device_type'>): boolean {
  const dt = String(order.device_type ?? '');
  if (CAR_HINT.test(dt)) return true;
  const variant = activeVariant(tallerVehiculosProfile, dt);
  return variant?.id === 'carro';
}

export function isMotoOrder(order: Pick<RepairOrder, 'device_type'>): boolean {
  const dt = String(order.device_type ?? '');
  if (MOTO_HINT.test(dt)) return true;
  const variant = activeVariant(tallerVehiculosProfile, dt);
  return variant?.id === 'moto';
}

/** Carros y motos — prueba ruta / manejo antes de entrega. */
export function needsRoadTestQc(order: Pick<RepairOrder, 'device_type'>): boolean {
  return isCarroOrder(order) || isMotoOrder(order);
}

/** Al guardar diagnóstico — QC de conducción obligatorio (carros + motos). */
export function applyCarroDiagnosisSideEffects(order: RepairOrder): Partial<RepairOrder> {
  if (!needsRoadTestQc(order)) return {};
  return { road_test_required: true };
}

export function buildCarRoadTestSnapshot(orders: RepairOrder[]): CarRoadTestSnapshot {
  const active = orders.filter(
    (o) =>
      needsRoadTestQc(o) &&
      o.status !== 'entregado' &&
      o.road_test_required === true &&
      !o.road_test_completed_at,
  );
  const value = active.reduce((s, o) => s + (o.diagnosis_total ?? o.estimated_cost ?? 0), 0);
  return {
    pendingCount: active.length,
    value,
    orderIds: active.map((o) => o.id),
  };
}
