import { isFirestoreActive } from '../lib/firebase';
import { fbUpdate } from '../lib/firestore';
import type { RepairOrder } from '../types/database';
import { getRepairOrder, patchLocalOrder } from './orders';

const ORDERS = 'repair_orders';

export type CarRoadTestPatch = Partial<
  Pick<RepairOrder, 'road_test_required' | 'road_test_completed' | 'road_test_completed_at'>
>;

export async function patchCarRoadTestFields(
  orderId: string,
  patch: CarRoadTestPatch,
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
