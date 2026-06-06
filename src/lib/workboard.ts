import type { RepairOrder } from '../types/database';

export type Priority = 'critico' | 'atencion' | 'normal';

/** Estados que NO cuentan como capital inmovilizado (orden cerrada). */
const CLOSED_STATUSES = new Set(['entregado']);

export function daysSince(iso: string | null | undefined): number {
  if (!iso) return 0;
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return 0;
  return Math.max(0, Math.floor((Date.now() - then) / 86_400_000));
}

export function isActive(o: RepairOrder): boolean {
  return !CLOSED_STATUSES.has(o.status) && !o.closed_at;
}

export function orderValue(o: RepairOrder): number {
  return Number(o.diagnosis_total ?? o.estimated_cost) || 0;
}

export function priorityOf(daysStopped: number): Priority {
  if (daysStopped > 7) return 'critico';
  if (daysStopped >= 3) return 'atencion';
  return 'normal';
}

export const PRIORITY_META: Record<Priority, { label: string; dot: string; row: string }> = {
  critico: { label: 'Crítico', dot: 'bg-rose-500', row: 'border-l-rose-500' },
  atencion: { label: 'Atención', dot: 'bg-amber-500', row: 'border-l-amber-500' },
  normal: { label: 'Normal', dot: 'bg-emerald-500', row: 'border-l-emerald-500' },
};

export interface BlockerGroup {
  id: string;
  label: string;
  hint: string;
  count: number;
  value: number;
  tone: string;
  orderIds: string[];
}

export interface AgingBucket {
  id: string;
  label: string;
  count: number;
  value: number;
  tone: string;
}

export interface WorkboardRow {
  order: RepairOrder;
  daysStopped: number;
  priority: Priority;
  value: number;
}

export interface Workboard {
  activeCount: number;
  totalRetained: number;
  blockers: BlockerGroup[];
  aging: AgingBucket[];
  rows: WorkboardRow[];
}

const STALE_DAYS = 10;

export function buildWorkboard(orders: RepairOrder[]): Workboard {
  const active = orders.filter(isActive);

  const rows: WorkboardRow[] = active
    .map((order) => {
      const daysStopped = daysSince(order.updated_at);
      return { order, daysStopped, priority: priorityOf(daysStopped), value: orderValue(order) };
    })
    .sort((a, b) => b.daysStopped - a.daysStopped);

  const totalRetained = rows.reduce((s, r) => s + r.value, 0);

  const sumValue = (list: WorkboardRow[]) => list.reduce((s, r) => s + r.value, 0);

  const incomplete = rows.filter((r) => r.order.status === 'recepcion_incompleta');
  const pendingDiagnosis = rows.filter(
    (r) => r.order.status === 'recepcion' && Boolean(r.order.reception_completed_at),
  );
  const waitingApproval = rows.filter((r) => r.order.status === 'esperando_aprobacion');
  const waitingPart = rows.filter((r) => r.order.status === 'esperando_repuesto');
  const stale = rows.filter((r) => r.daysStopped >= STALE_DAYS);

  const blockers: BlockerGroup[] = [
    {
      id: 'incompleta',
      label: 'Recepción incompleta',
      hint: 'Falta acta: fotos, firma o checklist',
      count: incomplete.length,
      value: sumValue(incomplete),
      tone: 'amber',
      orderIds: incomplete.map((r) => r.order.id),
    },
    {
      id: 'pendiente_diagnostico',
      label: 'Pendientes de diagnóstico',
      hint: 'Recepción lista — falta diagnóstico y presupuesto',
      count: pendingDiagnosis.length,
      value: sumValue(pendingDiagnosis),
      tone: 'sky',
      orderIds: pendingDiagnosis.map((r) => r.order.id),
    },
    {
      id: 'aprobacion',
      label: 'Esperando aprobación',
      hint: 'El cliente no ha respondido el presupuesto',
      count: waitingApproval.length,
      value: sumValue(waitingApproval),
      tone: 'amber',
      orderIds: waitingApproval.map((r) => r.order.id),
    },
    {
      id: 'repuesto',
      label: 'Esperando repuesto',
      hint: 'Bloqueado por compra de partes',
      count: waitingPart.length,
      value: sumValue(waitingPart),
      tone: 'orange',
      orderIds: waitingPart.map((r) => r.order.id),
    },
    {
      id: 'olvidados',
      label: `Sin actividad +${STALE_DAYS} días`,
      hint: 'Riesgo de cliente molesto / olvido',
      count: stale.length,
      value: sumValue(stale),
      tone: 'rose',
      orderIds: stale.map((r) => r.order.id),
    },
  ];

  const over = (d: number) => rows.filter((r) => r.daysStopped >= d);
  const aging: AgingBucket[] = [
    { id: 'd3', label: '+3 días detenidos', count: over(3).length, value: sumValue(over(3)), tone: 'emerald' },
    { id: 'd7', label: '+7 días detenidos', count: over(7).length, value: sumValue(over(7)), tone: 'amber' },
    { id: 'd15', label: '+15 días detenidos', count: over(15).length, value: sumValue(over(15)), tone: 'rose' },
  ];

  return { activeCount: active.length, totalRetained, blockers, aging, rows };
}
