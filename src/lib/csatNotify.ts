import type { BusinessProfile } from '../profiles/types';
import type { WorkshopSettings } from '../types/workshop';
import { ensureShare } from '../services/diagnosis';
import type { RepairOrder } from '../types/database';
import { buildCsatPortalMessage, openWhatsApp } from '../services/whatsapp';
import { repairOrderToServiceOrder } from './orderMapper';

/** Envía por WhatsApp el link del portal para calificar (1–5 estrellas). */
export async function sendCsatWhatsApp(
  ro: RepairOrder,
  orgId: string,
  profile: BusinessProfile,
  workshop: WorkshopSettings,
  client?: { name: string; phone: string; document?: string; email?: string },
): Promise<boolean> {
  if (workshop.autoCsatWhatsApp === false) return false;
  const phone = client?.phone?.trim() ?? '';
  if (!phone) return false;

  const token = await ensureShare(ro, orgId);
  const svc = repairOrderToServiceOrder(
    { ...ro, share_token: token },
    client
      ? {
          name: client.name,
          phone: client.phone,
          document: client.document ?? '',
          email: client.email ?? '',
        }
      : undefined,
  );
  openWhatsApp(phone, buildCsatPortalMessage(svc, token, profile));
  return true;
}

export function needsCsatReminder(
  ro: Pick<RepairOrder, 'delivered_confirmed_at' | 'status' | 'feedback_rating' | 'closed_at'>,
): boolean {
  const delivered =
    Boolean(ro.delivered_confirmed_at) || ro.status === 'entregado' || Boolean(ro.closed_at);
  return delivered && !ro.feedback_rating;
}
