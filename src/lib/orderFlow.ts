import type { OrderStatus } from '../types/order';

const STATUS_TO_FLOW: Record<OrderStatus, string> = {
  recepcion_incompleta: 'recepcion_incompleta',
  recibido: 'recepcion',
  diagnostico: 'diagnostico',
  esperando_aprobacion: 'esperando_aprobacion',
  esperando_repuesto: 'esperando_repuesto',
  reparacion: 'en_reparacion',
  control_calidad: 'control_calidad',
  listo: 'listo',
  entregado: 'entregado',
};

const FLOW_TO_STATUS: Record<string, OrderStatus> = {
  recepcion_incompleta: 'recepcion_incompleta',
  recepcion: 'recibido',
  diagnostico: 'diagnostico',
  esperando_aprobacion: 'esperando_aprobacion',
  esperando_repuesto: 'esperando_repuesto',
  en_reparacion: 'reparacion',
  control_calidad: 'control_calidad',
  listo: 'listo',
  entregado: 'entregado',
};

export function flowIdFromStatus(status: OrderStatus): string {
  return STATUS_TO_FLOW[status] ?? status;
}

export function statusFromFlowId(flowId: string): OrderStatus {
  return FLOW_TO_STATUS[flowId] ?? 'recibido';
}
