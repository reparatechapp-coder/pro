import type { MaintenanceContract, MaintenanceContractStatus, MaintenanceInterval } from '../types/maintenance';

export function intervalDays(interval: MaintenanceInterval, customDays: number): number {
  switch (interval) {
    case 'monthly':
      return 30;
    case 'bimonthly':
      return 60;
    case 'quarterly':
      return 90;
    case 'semiannual':
      return 180;
    case 'yearly':
      return 365;
    case 'custom':
      return Math.max(1, customDays || 30);
    default:
      return 30;
  }
}

/** Avanza una fecha ISO (YYYY-MM-DD) según el intervalo del contrato. */
export function addMaintenanceInterval(
  fromDateIso: string,
  interval: MaintenanceInterval,
  customDays = 30,
): string {
  const base = fromDateIso.slice(0, 10);
  const d = new Date(`${base}T12:00:00`);
  if (Number.isNaN(d.getTime())) return base;

  switch (interval) {
    case 'monthly':
      d.setMonth(d.getMonth() + 1);
      break;
    case 'bimonthly':
      d.setMonth(d.getMonth() + 2);
      break;
    case 'quarterly':
      d.setMonth(d.getMonth() + 3);
      break;
    case 'semiannual':
      d.setMonth(d.getMonth() + 6);
      break;
    case 'yearly':
      d.setFullYear(d.getFullYear() + 1);
      break;
    case 'custom':
      d.setDate(d.getDate() + Math.max(1, customDays));
      break;
  }
  return d.toISOString().slice(0, 10);
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function daysUntil(dueIso: string): number {
  const due = new Date(`${dueIso.slice(0, 10)}T12:00:00`);
  const now = new Date(`${todayIso()}T12:00:00`);
  return Math.round((due.getTime() - now.getTime()) / 86400000);
}

export function contractEffectiveStatus(c: MaintenanceContract): MaintenanceContractStatus {
  if (c.status === 'paused' || c.status === 'cancelled') return c.status;
  const today = todayIso();
  if (c.end_date && c.end_date < today) return 'expired';
  if (c.visits_included != null && c.visits_completed >= c.visits_included) return 'expired';
  return c.status;
}

export function isContractDue(c: MaintenanceContract, withinDays = 0): boolean {
  if (contractEffectiveStatus(c) !== 'active') return false;
  return daysUntil(c.next_due_date) <= withinDays;
}

export function isContractOverdue(c: MaintenanceContract): boolean {
  return contractEffectiveStatus(c) === 'active' && daysUntil(c.next_due_date) < 0;
}
