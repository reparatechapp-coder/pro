import type { RepairOrder, RepairOrderStatus } from '../types/database';

/** Primera entrada a cada etapa productiva (instrumentación Fase 2). */
export type StageTimestampField =
  | 'entered_diagnosis_at'
  | 'entered_approval_at'
  | 'entered_parts_at'
  | 'entered_repair_at'
  | 'entered_ready_at';

const STATUS_TO_FIELD: Partial<Record<RepairOrderStatus, StageTimestampField>> = {
  diagnostico: 'entered_diagnosis_at',
  esperando_aprobacion: 'entered_approval_at',
  esperando_repuesto: 'entered_parts_at',
  en_reparacion: 'entered_repair_at',
  listo: 'entered_ready_at',
};

type OrderStampSource = Pick<RepairOrder, StageTimestampField | 'status'>;

/** Marca la primera vez que la orden entra en `newStatus` (no sobrescribe). */
export function stageTimestampPatch(
  order: OrderStampSource,
  newStatus: RepairOrderStatus,
): Partial<RepairOrder> {
  const field = STATUS_TO_FIELD[newStatus];
  if (!field || order[field]) return {};
  return { [field]: new Date().toISOString() };
}

/** Fusiona parche de estado + timestamps si el status cambia. */
export function mergeStatusChangePatch(
  order: OrderStampSource,
  patch: Partial<RepairOrder>,
): Partial<RepairOrder> {
  const nextStatus = patch.status;
  if (!nextStatus || nextStatus === order.status) return patch;
  return { ...patch, ...stageTimestampPatch(order, nextStatus) };
}

export function stageFieldForStatus(status: RepairOrderStatus): StageTimestampField | null {
  return STATUS_TO_FIELD[status] ?? null;
}
