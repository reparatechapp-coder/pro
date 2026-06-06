import { isFirestoreActive } from '../lib/firebase';
import { fbUpdate } from '../lib/firestore';
import type { RepairOrder } from '../types/database';
import { getRepairOrder, patchLocalOrder } from './orders';

const ORDERS = 'repair_orders';

export type ElectroVisitPatch = Partial<
  Pick<
    RepairOrder,
    | 'visit_required'
    | 'visit_completed'
    | 'visit_completed_at'
    | 'second_visit_required'
    | 'second_visit_scheduled_at'
    | 'second_visit_completed_at'
  >
>;

export async function patchElectroVisitFields(
  orderId: string,
  patch: ElectroVisitPatch,
): Promise<RepairOrder | null> {
  const stamped: Partial<RepairOrder> = {
    ...patch,
    updated_at: new Date().toISOString(),
  };
  if (isFirestoreActive()) {
    await fbUpdate(ORDERS, orderId, stamped);
  } else {
    patchLocalOrder(orderId, stamped);
  }
  return getRepairOrder(orderId);
}
