import { isFirestoreActive } from '../lib/firebase';
import { fbUpdate } from '../lib/firestore';
import type { RepairOrder } from '../types/database';
import { getRepairOrder, patchLocalOrder } from './orders';

const ORDERS = 'repair_orders';

export type BiciTestRidePatch = Partial<
  Pick<RepairOrder, 'test_ride_required' | 'test_ride_completed' | 'test_ride_completed_at'>
>;

export async function patchBiciTestRideFields(
  orderId: string,
  patch: BiciTestRidePatch,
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
