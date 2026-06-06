import type { BusinessProfile } from '../profiles/types';
import type { ServiceOrder } from '../types/order';
import type { WorkshopSettings } from '../types/workshop';
import { buildStatusMessage, openWhatsApp } from '../services/whatsapp';

/** Abre WhatsApp con plantilla de estado si el taller lo tiene activado. */
export function maybeNotifyStatusChange(
  order: ServiceOrder,
  flowId: string,
  label: string,
  workshop: WorkshopSettings,
  profile: BusinessProfile,
  enabled: boolean,
): boolean {
  if (!enabled || !order.phone.trim()) return false;
  openWhatsApp(
    order.phone,
    buildStatusMessage(order, flowId, label, workshop, profile),
  );
  return true;
}
