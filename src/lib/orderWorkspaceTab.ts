import type { RepairOrder } from '../types/database';
import type { OrderWorkspaceTab, OrderStatus, ServiceOrder } from '../types/order';

const POST_RECEPTION_STATUSES: OrderStatus[] = [
  'recibido',
  'diagnostico',
  'esperando_aprobacion',
  'esperando_repuesto',
  'reparacion',
  'control_calidad',
  'listo',
  'entregado',
];

function receptionDone(order: ServiceOrder, ro?: RepairOrder | null): boolean {
  return Boolean(order.receptionCompleted || ro?.reception_completed_at);
}

/** Pestaña inicial al abrir una orden guardada (evita «Nueva orden» en recepciones ya confirmadas). */
export function defaultWorkspaceTab(
  order: ServiceOrder,
  ro?: RepairOrder | null,
): OrderWorkspaceTab {
  if (!order.dbOrderId) return 'datos';

  if (!receptionDone(order, ro)) {
    if (order.clientName.trim() && order.declaredFault.trim()) return 'recepcion';
    return 'datos';
  }

  if (order.status === 'listo' || order.status === 'entregado') return 'cobro';
  if (order.status === 'control_calidad') return 'muro';

  if (POST_RECEPTION_STATUSES.includes(order.status)) return 'diagnostico';

  return 'diagnostico';
}
