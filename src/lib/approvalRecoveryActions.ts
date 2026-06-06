import type { Customer, RepairOrder } from '../types/database';
import { repairOrderToServiceOrder } from './orderMapper';
import {
  APPROVAL_REMINDER_MIN_HOURS,
  isEligibleForApprovalReminder,
} from './approvalRecovery';
import { buildApprovalReminderMessage, openWhatsApp } from '../services/whatsapp';

/** Recordatorio individual desde tarjeta Kanban — respeta regla de 48 h. */
export function openSingleApprovalReminder(
  order: RepairOrder,
  client: Customer | undefined,
  onToast: (msg: string) => void,
): void {
  if (!isEligibleForApprovalReminder(order)) {
    onToast(`Espera al menos ${APPROVAL_REMINDER_MIN_HOURS} h desde el envío del presupuesto`);
    return;
  }
  const phone = client?.phone?.trim();
  if (!phone) {
    onToast('Sin teléfono del cliente');
    return;
  }
  const token = order.share_token ?? '';
  if (!token) {
    onToast('Sin enlace de portal — envía el diagnóstico primero');
    return;
  }
  const svc = repairOrderToServiceOrder(order, client);
  openWhatsApp(phone, buildApprovalReminderMessage(svc, token));
  onToast('WhatsApp — recordatorio de aprobación');
}
