import type { RepairOrder, RepairOrderStatus } from '../types/database';

/** Horas transcurridas desde un ISO (preciso para temporizadores SLA). */
export function hoursSince(iso: string | null | undefined): number {
  if (!iso) return 0;
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return 0;
  return Math.max(0, Math.round(((Date.now() - then) / 3_600_000) * 10) / 10);
}

/** Horas máximas en un estado antes de marcar incumplimiento SLA (por perfil). */
const SLA_HOURS: Record<string, Partial<Record<RepairOrderStatus, number>>> = {
  electronicos: {
    recepcion_incompleta: 24,
    recepcion: 8,
    diagnostico: 48,
    esperando_aprobacion: 72,
    esperando_repuesto: 120,
    en_reparacion: 96,
    control_calidad: 24,
    listo: 72,
  },
  'taller-vehiculos': {
    recepcion_incompleta: 48,
    recepcion: 24,
    diagnostico: 72,
    esperando_aprobacion: 96,
    esperando_repuesto: 168,
    en_reparacion: 120,
    control_calidad: 48,
    listo: 120,
  },
  electrodomesticos: {
    recepcion_incompleta: 48,
    recepcion: 16,
    diagnostico: 72,
    esperando_aprobacion: 96,
    esperando_repuesto: 144,
    en_reparacion: 120,
    control_calidad: 48,
    listo: 96,
  },
  garantias: {
    recepcion_incompleta: 24,
    recepcion: 8,
    diagnostico: 48,
    esperando_aprobacion: 120,
    esperando_repuesto: 168,
    en_reparacion: 96,
    control_calidad: 24,
    listo: 48,
  },
};

const DEFAULT_SLA = SLA_HOURS.electronicos;

export interface SlaState {
  status: RepairOrderStatus;
  limitHours: number;
  hoursInStatus: number;
  breached: boolean;
  /** Horas restantes si no incumplido; negativo = exceso */
  hoursRemaining: number;
}

export function slaLimitHours(profileId: string, status: RepairOrderStatus): number {
  const map = SLA_HOURS[profileId] ?? DEFAULT_SLA;
  return map[status] ?? 72;
}

export function computeSlaState(order: RepairOrder, profileId: string): SlaState | null {
  if (order.status === 'entregado' || order.closed_at) return null;
  const limitHours = slaLimitHours(profileId, order.status);
  const hoursInStatus = hoursSince(order.updated_at);
  const breached = hoursInStatus > limitHours;
  return {
    status: order.status,
    limitHours,
    hoursInStatus: Math.round(hoursInStatus * 10) / 10,
    breached,
    hoursRemaining: Math.round((limitHours - hoursInStatus) * 10) / 10,
  };
}

export function countSlaBreaches(orders: RepairOrder[], profileId: string): number {
  return orders.filter((o) => computeSlaState(o, profileId)?.breached).length;
}

export function formatSlaBadge(sla: SlaState): { label: string; tone: 'ok' | 'warn' | 'bad' } {
  if (sla.breached) {
    const over = Math.max(1, Math.ceil(Math.abs(sla.hoursRemaining)));
    return { label: `SLA +${over}h`, tone: 'bad' };
  }
  const left = Math.max(0, Math.ceil(sla.hoursRemaining));
  const ratio = sla.limitHours > 0 ? left / sla.limitHours : 1;
  if (ratio <= 0.2) return { label: `SLA ${left}h`, tone: 'warn' };
  return { label: `SLA ${left}h`, tone: 'ok' };
}
