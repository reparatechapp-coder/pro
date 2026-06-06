import type { RepairOrder } from '../types/database';

export interface WarrantyStatus {
  active: boolean;
  deliveredAt: string | null;
  expiresAt: string;
  daysLeft: number;
}

function deliveredDate(o: RepairOrder): string | null {
  return o.delivered_confirmed_at ?? o.closed_at ?? null;
}

/** Estado de garantía de una orden entregada, según los días de garantía del taller. */
export function warrantyForOrder(o: RepairOrder, warrantyDays: number): WarrantyStatus | null {
  const d = deliveredDate(o);
  if (!d || warrantyDays <= 0) return null;
  const start = new Date(d).getTime();
  if (Number.isNaN(start)) return null;
  const expires = start + warrantyDays * 86_400_000;
  const now = Date.now();
  return {
    active: now <= expires,
    deliveredAt: d,
    expiresAt: new Date(expires).toISOString(),
    daysLeft: Math.ceil((expires - now) / 86_400_000),
  };
}

/** Garantía vigente más relevante (la que vence más tarde) dentro de un historial. */
export function activeWarranty(
  history: RepairOrder[],
  warrantyDays: number,
): { order: RepairOrder; status: WarrantyStatus } | null {
  let best: { order: RepairOrder; status: WarrantyStatus } | null = null;
  for (const o of history) {
    const st = warrantyForOrder(o, warrantyDays);
    if (st?.active && (!best || st.expiresAt > best.status.expiresAt)) {
      best = { order: o, status: st };
    }
  }
  return best;
}
