import { isFirestoreActive } from '../lib/firebase';
import { fbUpdate } from '../lib/firestore';
import { mergeStatusChangePatch } from '../lib/orderStageTimestamps';
import { scheduleB2bPortalSync } from '../services/b2bPortalSync';
import { getOrderByShareToken } from '../services/portalShare';
import { patchLocalOrder } from '../services/orders';
import type { RepairOrder } from '../types/database';

const ORDERS = 'repair_orders';
const SHARES = 'shares';

/** Portal público escribe en `shares`; la app del taller lee `repair_orders`. */
export async function applySharePatch(token: string, patch: Partial<RepairOrder>): Promise<RepairOrder | null> {
  const order = await getOrderByShareToken(token);
  const orderId = order?.id ?? (order as { order_id?: string } | null)?.order_id;
  if (!order || !orderId) return null;

  let stamped: Partial<RepairOrder> = { ...patch, updated_at: new Date().toISOString() };
  if (patch.status) {
    stamped = { ...mergeStatusChangePatch(order, patch), updated_at: new Date().toISOString() };
  }

  if (isFirestoreActive()) {
    await fbUpdate(SHARES, token, stamped);
    try {
      await fbUpdate(ORDERS, orderId, stamped);
      if (order.organization_id && order.customer_id) {
        scheduleB2bPortalSync(order.organization_id, order.customer_id);
      }
    } catch {
      // Sin login el cliente solo puede escribir en `shares`; la orden del taller se sincroniza vía reglas portal.
    }
  } else {
    patchLocalOrder(orderId, stamped);
  }
  return { ...order, id: orderId, ...stamped } as RepairOrder;
}
