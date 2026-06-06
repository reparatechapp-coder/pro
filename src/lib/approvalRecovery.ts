import type { Customer, RepairOrder } from '../types/database';
import { hoursSince } from './sla';
import { orderValue } from './workboard';

/** Mínimo de horas desde el envío del presupuesto para recordar al cliente. */
export const APPROVAL_REMINDER_MIN_HOURS = 48;

/** Prioridad alta — más urgente en la cola de recuperación. */
export const APPROVAL_REMINDER_HIGH_PRIORITY_HOURS = 72;

export interface ApprovalRecoverySnapshot {
  waitingCount: number;
  waitingValue: number;
  eligibleCount: number;
  eligibleValue: number;
  highPriorityCount: number;
}

export interface ApprovalRecoveryItem {
  order: RepairOrder;
  customer: Customer | undefined;
  hoursSinceSent: number;
  highPriority: boolean;
  value: number;
  canWhatsApp: boolean;
  skipReason?: string;
}

export function hoursSinceDiagnosisSent(order: RepairOrder): number {
  if (!order.diagnosis_sent_at) return 0;
  return hoursSince(order.diagnosis_sent_at);
}

export function isEligibleForApprovalReminder(order: RepairOrder): boolean {
  return (
    order.status === 'esperando_aprobacion' &&
    Boolean(order.diagnosis_sent_at) &&
    hoursSinceDiagnosisSent(order) >= APPROVAL_REMINDER_MIN_HOURS
  );
}

export function buildApprovalRecoverySnapshot(orders: RepairOrder[]): ApprovalRecoverySnapshot {
  const waiting = orders.filter((o) => o.status === 'esperando_aprobacion');
  const eligible = waiting.filter(isEligibleForApprovalReminder);
  const highPriority = eligible.filter(
    (o) => hoursSinceDiagnosisSent(o) >= APPROVAL_REMINDER_HIGH_PRIORITY_HOURS,
  );

  return {
    waitingCount: waiting.length,
    waitingValue: waiting.reduce((s, o) => s + orderValue(o), 0),
    eligibleCount: eligible.length,
    eligibleValue: eligible.reduce((s, o) => s + orderValue(o), 0),
    highPriorityCount: highPriority.length,
  };
}

export function buildApprovalRecoveryQueue(
  orders: RepairOrder[],
  customers: Record<string, Customer>,
): ApprovalRecoveryItem[] {
  return orders
    .filter(isEligibleForApprovalReminder)
    .map((order) => {
      const customer = customers[order.customer_id];
      const hours = hoursSinceDiagnosisSent(order);
      const phone = customer?.phone?.trim();
      let canWhatsApp = Boolean(phone);
      let skipReason: string | undefined;
      if (!phone) {
        canWhatsApp = false;
        skipReason = 'Sin teléfono';
      } else if (!order.share_token) {
        canWhatsApp = false;
        skipReason = 'Sin enlace de portal';
      }
      return {
        order,
        customer,
        hoursSinceSent: hours,
        highPriority: hours >= APPROVAL_REMINDER_HIGH_PRIORITY_HOURS,
        value: orderValue(order),
        canWhatsApp,
        skipReason,
      };
    })
    .sort((a, b) => b.hoursSinceSent - a.hoursSinceSent);
}

export function formatHoursWaiting(hours: number): string {
  if (hours < 24) return `${Math.floor(hours)} h`;
  const days = Math.floor(hours / 24);
  return days === 1 ? '1 día' : `${days} días`;
}
