import { isFirestoreActive } from '../lib/firebase';
import { fbUpdate } from '../lib/firestore';
import { applySharePatch } from '../lib/shareSync';
import { ensureShareDocument, getOrderByShareToken } from './portalShare';
import { patchLocalOrder } from './orders';
import type { RepairOrder } from '../types/database';

const ORDERS = 'repair_orders';

/**
 * Garantiza token + documento público para confirmación de entrega (QR del recibo).
 */
export async function ensureShareForDelivery(order: RepairOrder, orgId: string): Promise<string> {
  const token = await ensureShareDocument(order, orgId);
  const snapshot: Partial<RepairOrder> = { share_token: token, status: 'listo' };

  if (isFirestoreActive()) {
    if (order.status !== 'listo') {
      await fbUpdate(ORDERS, order.id, { ...snapshot, updated_at: new Date().toISOString() }).catch(
        () => undefined,
      );
    }
  } else if (order.status !== 'listo') {
    patchLocalOrder(order.id, snapshot);
  }

  return token;
}

/** El cliente confirma que recibió su equipo a satisfacción (cierra el servicio). */
export async function confirmDelivery(
  token: string,
  signer = '',
): Promise<RepairOrder | null> {
  const order = await getOrderByShareToken(token);
  if (!order) return null;
  if (order.delivered_confirmed_at) return order;

  const patch: Partial<RepairOrder> = {
    status: 'entregado',
    delivered_confirmed_at: new Date().toISOString(),
    delivery_signer: signer || null,
    closed_at: new Date().toISOString(),
  };

  return applySharePatch(token, patch);
}

/** El cliente califica el servicio (CSAT) desde el portal tras la entrega. */
export async function saveDeliveryRating(
  token: string,
  rating: number,
  comment = '',
): Promise<RepairOrder | null> {
  return applySharePatch(token, {
    feedback_rating: rating,
    feedback_comment: comment || null,
  });
}
