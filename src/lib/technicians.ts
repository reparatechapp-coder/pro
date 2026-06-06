import type { RepairOrder } from '../types/database';

export const TECH_FILTER_ALL = 'all';
export const TECH_FILTER_UNASSIGNED = '__unassigned__';

/** Técnico responsable (asignación explícita gana sobre diagnóstico). */
export function technicianOf(order: Pick<RepairOrder, 'assigned_technician' | 'diagnosis_technician'>): string {
  return (order.assigned_technician || order.diagnosis_technician || '').trim();
}

export function isUnassigned(order: Pick<RepairOrder, 'assigned_technician' | 'diagnosis_technician'>): boolean {
  return !technicianOf(order);
}

/** Lista única para filtros y selects: configuración + nombres ya usados en órdenes. */
export function buildTechnicianRoster(
  configured: string[] | undefined,
  orders: RepairOrder[],
  fallbackName?: string | null,
): string[] {
  const set = new Set<string>();
  for (const t of configured ?? []) {
    const n = t.trim();
    if (n) set.add(n);
  }
  for (const o of orders) {
    const n = technicianOf(o);
    if (n) set.add(n);
  }
  const fb = fallbackName?.trim();
  if (fb) set.add(fb);
  return [...set].sort((a, b) => a.localeCompare(b, 'es'));
}

export function filterOrdersByTechnician(orders: RepairOrder[], filter: string): RepairOrder[] {
  if (filter === TECH_FILTER_ALL) return orders;
  if (filter === TECH_FILTER_UNASSIGNED) return orders.filter(isUnassigned);
  return orders.filter((o) => technicianOf(o) === filter);
}

export function countByTechnician(orders: RepairOrder[], name: string): number {
  return orders.filter((o) => technicianOf(o) === name).length;
}
