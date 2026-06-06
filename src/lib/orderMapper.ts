import type { RepairOrder } from '../types/database';
import type { ServiceOrder } from '../types/order';
import { statusFromFlowId } from './orderFlow';

export function repairOrderToServiceOrder(
  ro: RepairOrder,
  client?: { name: string; phone: string; document: string; email: string },
): ServiceOrder {
  return {
    orderNumber: ro.order_number,
    date: ro.created_at.slice(0, 10),
    clientName: client?.name ?? '',
    phone: client?.phone ?? '',
    document: client?.document ?? '',
    email: client?.email ?? '',
    status: statusFromFlowId(ro.status),
    paymentMethod: (ro.payment_method as ServiceOrder['paymentMethod']) || 'efectivo',
    deviceType: (ro.device_type as ServiceOrder['deviceType']) || 'celular',
    brand: ro.device_brand ?? '',
    model: ro.device_model ?? '',
    imei: ro.device_imei ?? '',
    serial: ro.device_serial ?? '',
    color: ro.device_color ?? '',
    storage: ro.device_storage ?? '',
    powersOn: ro.device_powers_on ?? true,
    accessories: ro.accessories ?? '',
    physicalState: ro.physical_state ?? '',
    observations: ro.observations ?? '',
    declaredFault: ro.failure_reported ?? '',
    repairWork: ro.repair_description ?? '',
    entryDate: ro.created_at.slice(0, 10),
    deliveryDate: '',
    budget: Number(ro.estimated_cost) || 0,
    deposit: Number(ro.deposit) || 0,
    surchargePercent: 5,
    pattern: ro.pattern_code ?? '',
    pin: ro.pin_code ?? '',
    profileData: ro.profile_data ?? {},
    customerId: ro.customer_id,
    deviceId: ro.device_id ?? undefined,
    dbOrderId: ro.id,
    receptionCompleted: Boolean(ro.reception_completed_at),
    receptionDurationSeconds: ro.reception_duration_seconds ?? null,
    feedbackRating: ro.feedback_rating ?? null,
  };
}
