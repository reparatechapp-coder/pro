import { orderChargeAmount } from './orderMoney';
import { computeSlaState } from './sla';
import { buildWorkboard, isActive, daysSince } from './workboard';
import type { RepairOrder } from '../types/database';
import type { OrderPayment } from '../types/finance';

export interface TechEfficiencyRow {
  name: string;
  activeOrders: number;
  delivered30d: number;
  avgDaysToClose: number | null;
  slaBreaches: number;
}

export interface SlaViolationRow {
  orderId: string;
  orderNumber: string;
  status: string;
  hoursInStatus: number;
  limitHours: number;
  technician: string;
}

export interface ExecutiveSnapshot {
  workboard: ReturnType<typeof buildWorkboard>;
  openOrders: number;
  delivered30d: number;
  created30d: number;
  collected30d: number;
  pendingCollect: number;
  avgReceptionSec: number | null;
  receptionUnder90Pct: number | null;
  avgCsat: number | null;
  csatCount: number;
  slaBreaches: number;
  slaViolations: SlaViolationRow[];
  techRows: TechEfficiencyRow[];
}

function withinDays(iso: string | null | undefined, days: number): boolean {
  if (!iso) return false;
  return daysSince(iso) <= days;
}

export function buildExecutiveSnapshot(
  orders: RepairOrder[],
  payments: OrderPayment[],
  profileId: string,
): ExecutiveSnapshot {
  const workboard = buildWorkboard(orders);
  const active = orders.filter(isActive);

  const delivered30d = orders.filter(
    (o) => o.status === 'entregado' && withinDays(o.closed_at ?? o.updated_at, 30),
  ).length;

  const created30d = orders.filter((o) => withinDays(o.created_at, 30)).length;

  const collected30d = payments
    .filter((p) => withinDays(p.created_at, 30))
    .reduce((s, p) => s + p.amount, 0);

  let pendingCollect = 0;
  for (const o of active) {
    const due = orderChargeAmount(o, undefined);
    pendingCollect += Math.max(0, due - (o.deposit ?? 0));
  }

  const withReception = orders.filter((o) => (o.reception_duration_seconds ?? 0) > 0);
  const durations = withReception.map((o) => o.reception_duration_seconds!);
  const avgReceptionSec =
    durations.length > 0
      ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
      : null;
  const under90 = durations.filter((s) => s < 90).length;
  const receptionUnder90Pct =
    durations.length > 0 ? Math.round((under90 / durations.length) * 100) : null;

  const withCsat = orders.filter((o) => o.feedback_rating);
  const avgCsat =
    withCsat.length > 0
      ? Math.round(
          (withCsat.reduce((s, o) => s + (o.feedback_rating ?? 0), 0) / withCsat.length) * 10,
        ) / 10
      : null;

  const slaViolations: SlaViolationRow[] = [];
  for (const o of active) {
    const sla = computeSlaState(o, profileId);
    if (sla?.breached) {
      slaViolations.push({
        orderId: o.id,
        orderNumber: o.order_number,
        status: o.status,
        hoursInStatus: sla.hoursInStatus,
        limitHours: sla.limitHours,
        technician: o.assigned_technician || o.diagnosis_technician || 'Sin asignar',
      });
    }
  }
  slaViolations.sort((a, b) => b.hoursInStatus - a.hoursInStatus);

  const techMap = new Map<string, TechEfficiencyRow>();

  function techKey(o: RepairOrder): string {
    return o.assigned_technician || o.diagnosis_technician || 'Sin asignar';
  }

  for (const o of orders) {
    const key = techKey(o);
    if (!techMap.has(key)) {
      techMap.set(key, {
        name: key,
        activeOrders: 0,
        delivered30d: 0,
        avgDaysToClose: null,
        slaBreaches: 0,
      });
    }
    const row = techMap.get(key)!;
    if (isActive(o)) row.activeOrders += 1;
    if (o.status === 'entregado' && withinDays(o.closed_at ?? o.updated_at, 30)) {
      row.delivered30d += 1;
    }
    const sla = computeSlaState(o, profileId);
    if (sla?.breached) row.slaBreaches += 1;
  }

  const closeDurations: Record<string, number[]> = {};
  for (const o of orders) {
    if (o.status !== 'entregado' || !o.closed_at) continue;
    const key = techKey(o);
    const created = new Date(o.created_at).getTime();
    const closed = new Date(o.closed_at).getTime();
    if (Number.isNaN(created) || Number.isNaN(closed)) continue;
    const days = Math.max(0, Math.floor((closed - created) / 86_400_000));
    if (!closeDurations[key]) closeDurations[key] = [];
    closeDurations[key].push(days);
  }

  for (const [key, days] of Object.entries(closeDurations)) {
    const row = techMap.get(key);
    if (row && days.length > 0) {
      row.avgDaysToClose = Math.round(days.reduce((a, b) => a + b, 0) / days.length);
    }
  }

  const techRows = [...techMap.values()].sort(
    (a, b) => b.activeOrders - a.activeOrders || b.delivered30d - a.delivered30d,
  );

  return {
    workboard,
    openOrders: active.length,
    delivered30d,
    created30d,
    collected30d,
    pendingCollect,
    avgReceptionSec,
    receptionUnder90Pct,
    avgCsat,
    csatCount: withCsat.length,
    slaBreaches: slaViolations.length,
    slaViolations: slaViolations.slice(0, 12),
    techRows,
  };
}
