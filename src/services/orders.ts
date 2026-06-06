import { logOrderEvent } from './audit';
import { scheduleB2bPortalSync } from './b2bPortalSync';
import { applyBranchFilter } from '../lib/branchFilter';
import { localOrders } from '../lib/localDb';
import { isFirestoreActive } from '../lib/firebase';
import { getActiveBranchId } from './branches';
import { fbCreate, fbGet, fbListWhere, fbUpdate, sortByDesc } from '../lib/firestore';
import { mergeStatusChangePatch } from '../lib/orderStageTimestamps';
import { applyElectroReceptionSideEffects } from '../lib/electroVisits';
import type { RepairOrder, RepairOrderStatus } from '../types/database';
import type { ServiceOrder } from '../types/order';

const ORDERS = 'repair_orders';
const SHARES = 'shares';

export interface UpsertOrderInput {
  organizationId: string;
  customerId: string;
  deviceId?: string | null;
  order: ServiceOrder;
  existingOrderId?: string;
  /** Sucursal activa al guardar (F10). */
  branchId?: string | null;
}

function mapFormToRow(input: UpsertOrderInput): Record<string, unknown> {
  const { order, organizationId, customerId, deviceId } = input;
  return {
    organization_id: organizationId,
    customer_id: customerId,
    device_id: deviceId ?? null,
    order_number: order.orderNumber,
    failure_reported: order.declaredFault,
    repair_description: order.repairWork,
    physical_state: order.physicalState,
    observations: order.observations,
    estimated_cost: order.budget,
    deposit: order.deposit,
    payment_method: order.paymentMethod,
    accessories: order.accessories,
    device_type: order.deviceType,
    device_brand: order.brand,
    device_model: order.model,
    device_imei: order.imei,
    device_serial: order.serial,
    device_color: order.color,
    device_storage: order.storage,
    device_powers_on: order.powersOn,
    profile_data: order.profileData ?? {},
    pattern_code: order.pattern,
    pin_code: order.pin,
  };
}

export async function upsertRepairOrder(
  input: UpsertOrderInput,
  userId: string | null = null,
): Promise<RepairOrder> {
  const row = mapFormToRow(input);
  const branchId =
    input.branchId ?? getActiveBranchId(input.organizationId) ?? null;
  if (branchId) row.branch_id = branchId;

  if (isFirestoreActive()) {
    if (input.existingOrderId) {
      await fbUpdate(ORDERS, input.existingOrderId, row);
      const updated = await fbGet<RepairOrder>(ORDERS, input.existingOrderId);
      scheduleB2bPortalSync(input.organizationId, input.customerId);
      return updated as RepairOrder;
    }
    const created = (await fbCreate(ORDERS, {
      ...row,
      status: 'recepcion',
      closed_at: null,
      reception_completed_at: null,
    })) as unknown as RepairOrder;
    await logOrderEvent({
      organizationId: input.organizationId,
      orderId: created.id,
      userId,
      eventType: 'ORDER_CREATED',
      description: `Orden #${created.order_number}`,
    });
    scheduleB2bPortalSync(input.organizationId, input.customerId);
    return created;
  }

  const created = localOrders.upsert(input.organizationId, input.customerId, {
    id: input.existingOrderId,
    branch_id: branchId,
    device_id: input.deviceId,
    order_number: input.order.orderNumber,
    failure_reported: input.order.declaredFault,
    repair_description: input.order.repairWork,
    physical_state: input.order.physicalState,
    observations: input.order.observations,
    estimated_cost: input.order.budget,
    deposit: input.order.deposit,
    payment_method: input.order.paymentMethod,
    accessories: input.order.accessories,
    device_type: input.order.deviceType,
    device_brand: input.order.brand,
    device_model: input.order.model,
    device_imei: input.order.imei,
    device_serial: input.order.serial,
    device_color: input.order.color,
    device_storage: input.order.storage,
    device_powers_on: input.order.powersOn,
    profile_data: input.order.profileData ?? {},
    pattern_code: input.order.pattern,
    pin_code: input.order.pin,
  });
  if (!input.existingOrderId) {
    await logOrderEvent({
      organizationId: input.organizationId,
      orderId: created.id,
      userId,
      eventType: 'ORDER_CREATED',
      description: `Orden #${created.order_number}`,
    });
  }
  return created;
}

export async function listOrgRepairOrders(
  organizationId: string,
  opts?: { skipBranchFilter?: boolean },
): Promise<RepairOrder[]> {
  let rows: RepairOrder[];
  if (isFirestoreActive()) {
    rows = await fbListWhere<RepairOrder>(ORDERS, [['organization_id', '==', organizationId]]);
  } else {
    const key = 'reparatech-local-db';
    const all = JSON.parse(localStorage.getItem(key) || '{}') as { repair_orders: RepairOrder[] };
    rows = (all.repair_orders ?? []).filter((o) => o.organization_id === organizationId);
  }
  const sorted = sortByDesc(rows, 'created_at');
  return opts?.skipBranchFilter ? sorted : applyBranchFilter(sorted);
}

export function patchLocalOrder(orderId: string, patch: Partial<RepairOrder>): void {
  const key = 'reparatech-local-db';
  const all = JSON.parse(localStorage.getItem(key) || '{}') as { repair_orders: RepairOrder[] };
  const orders = all.repair_orders ?? [];
  const idx = orders.findIndex((o) => o.id === orderId);
  if (idx >= 0) {
    orders[idx] = { ...orders[idx], ...patch, updated_at: new Date().toISOString() };
    localStorage.setItem(key, JSON.stringify({ ...all, repair_orders: orders }));
  }
}

export async function markReceptionStarted(orderId: string): Promise<void> {
  const t = new Date().toISOString();
  if (isFirestoreActive()) {
    await fbUpdate(ORDERS, orderId, { reception_started_at: t });
    return;
  }
  patchLocalOrder(orderId, { reception_started_at: t });
}

export async function saveReceptionTiming(orderId: string, durationSeconds: number): Promise<void> {
  const finished = new Date().toISOString();
  const order = await getRepairOrder(orderId);
  const electroPatch = order ? applyElectroReceptionSideEffects(order) : {};
  const patch = {
    reception_finished_at: finished,
    reception_duration_seconds: durationSeconds,
    reception_completed_at: finished,
    ...electroPatch,
  };
  if (isFirestoreActive()) {
    await fbUpdate(ORDERS, orderId, patch);
    return;
  }
  patchLocalOrder(orderId, patch);
}

export async function saveOrderFeedback(orderId: string, rating: number, comment = ''): Promise<void> {
  const patch = { feedback_rating: rating, feedback_comment: comment || null };
  if (isFirestoreActive()) {
    await fbUpdate(ORDERS, orderId, patch);
    return;
  }
  patchLocalOrder(orderId, patch);
}

export async function saveReceptionVideoUrl(orderId: string, url: string | null): Promise<void> {
  const patch = { reception_video_url: url };
  if (isFirestoreActive()) {
    await fbUpdate(ORDERS, orderId, patch);
    return;
  }
  patchLocalOrder(orderId, patch);
}

export async function markReceptionCompleted(orderId: string): Promise<void> {
  const t = new Date().toISOString();
  const order = await getRepairOrder(orderId);
  const electroPatch = order ? applyElectroReceptionSideEffects(order) : {};
  const patch = { reception_completed_at: t, ...electroPatch };
  if (isFirestoreActive()) {
    await fbUpdate(ORDERS, orderId, patch);
    return;
  }
  patchLocalOrder(orderId, patch);
}

/** Cambia el estado de una orden, registra auditoría y sincroniza el portal del cliente. */
export async function setOrderStatus(
  orderId: string,
  status: RepairOrderStatus,
  opts: { organizationId: string; userId?: string | null; label?: string },
): Promise<void> {
  const current = await getRepairOrder(orderId);
  let patch: Partial<RepairOrder> = { status };
  if (status === 'entregado') patch.closed_at = new Date().toISOString();
  if (current) {
    patch = mergeStatusChangePatch(current, patch);
  }

  if (isFirestoreActive()) {
    await fbUpdate(ORDERS, orderId, { ...patch, updated_at: new Date().toISOString() });
    const ro = await fbGet<RepairOrder>(ORDERS, orderId);
    if (ro?.share_token) {
      await fbUpdate(SHARES, ro.share_token, { ...patch }).catch(() => undefined);
    }
    if (ro?.customer_id) scheduleB2bPortalSync(opts.organizationId, ro.customer_id);
  } else {
    patchLocalOrder(orderId, patch);
  }

  await logOrderEvent({
    organizationId: opts.organizationId,
    orderId,
    userId: opts.userId ?? null,
    eventType: 'STATUS_CHANGED',
    description: `Estado: ${opts.label ?? status}`,
  }).catch(() => undefined);
}

/** Asigna (o reasigna) el técnico responsable de la orden. */
export async function assignTechnician(
  orderId: string,
  technician: string,
  opts?: { organizationId?: string; userId?: string | null },
): Promise<void> {
  const name = technician.trim();
  const patch = {
    assigned_technician: name || null,
    updated_at: new Date().toISOString(),
  };
  if (isFirestoreActive()) {
    await fbUpdate(ORDERS, orderId, patch);
  } else {
    patchLocalOrder(orderId, patch);
  }
  if (opts?.organizationId) {
    await logOrderEvent({
      organizationId: opts.organizationId,
      orderId,
      userId: opts.userId ?? null,
      eventType: 'TECHNICIAN_ASSIGNED',
      description: name ? `Asignado a ${name}` : 'Sin técnico asignado',
      metadata: { technician: name || null },
    }).catch(() => undefined);
  }
}

export interface DeviceHistoryQuery {
  imei?: string;
  serial?: string;
  plate?: string;
  vin?: string;
  excludeOrderId?: string;
}

function norm(s: string | undefined | null): string {
  return (s ?? '').trim().toLowerCase();
}

/** Historial clínico: órdenes del mismo equipo (IMEI, serie, placa o VIN según perfil). */
export async function listDeviceHistory(
  organizationId: string,
  opts: DeviceHistoryQuery,
): Promise<RepairOrder[]> {
  const imei = norm(opts.imei);
  const serial = norm(opts.serial);
  const plate = norm(opts.plate);
  const vin = norm(opts.vin);
  if (!imei && !serial && !plate && !vin) return [];

  const all = await listOrgRepairOrders(organizationId);
  return all.filter((o) => {
    if (o.id === opts.excludeOrderId) return false;
    const pd = o.profile_data ?? {};
    const oPlate = norm(pd.placa ?? pd.plate);
    const oVin = norm(pd.vin);
    const oImei = norm(o.device_imei);
    const oSerial = norm(o.device_serial ?? pd.imei);

    if (plate && oPlate && oPlate === plate) return true;
    if (vin && oVin && oVin === vin) return true;
    if (imei && oImei && oImei === imei) return true;
    if (serial && oSerial && oSerial === serial) return true;
    return false;
  });
}

export async function getRepairOrder(orderId: string): Promise<RepairOrder | null> {
  if (isFirestoreActive()) {
    return fbGet<RepairOrder>(ORDERS, orderId);
  }
  return localOrders.get(orderId);
}
