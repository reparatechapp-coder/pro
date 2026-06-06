import type { BusinessProfile } from '../profiles/types';
import type { RepairOrderStatus } from '../types/database';
import type { StatusMacro } from '../types/macros';
import type { WorkshopSettings } from '../types/workshop';
import { logOrderEvent } from '../services/audit';
import { getRepairOrder } from '../services/orders';
import { repairOrderToServiceOrder } from './orderMapper';
import { maybeNotifyStatusChange } from './statusNotify';
import { getCustomer } from '../services/customers';

export async function applyStatusMacros(opts: {
  orderId: string;
  newStatus: RepairOrderStatus;
  organizationId: string;
  userId: string | null;
  workshop: WorkshopSettings;
  profile: BusinessProfile;
  macros: StatusMacro[];
}): Promise<{ whatsApp: boolean; notes: number }> {
  const hits = opts.macros.filter((m) => m.onStatus === opts.newStatus);
  if (hits.length === 0) return { whatsApp: false, notes: 0 };

  const ro = await getRepairOrder(opts.orderId);
  if (!ro) return { whatsApp: false, notes: 0 };

  const client = ro.customer_id ? await getCustomer(ro.customer_id) : null;
  const svc = repairOrderToServiceOrder(
    ro,
    client
      ? { name: client.name, phone: client.phone, document: client.document, email: client.email }
      : undefined,
  );

  let whatsApp = false;
  let notes = 0;

  for (const macro of hits) {
    if (macro.internalNote?.trim()) {
      await logOrderEvent({
        organizationId: opts.organizationId,
        orderId: opts.orderId,
        userId: opts.userId,
        eventType: 'MACRO_NOTE',
        description: macro.internalNote.trim(),
        metadata: { macroId: macro.id, status: opts.newStatus },
      }).catch(() => undefined);
      notes += 1;
    }
    if (macro.sendWhatsApp && !whatsApp) {
      const step = opts.profile.statusFlow.find((s) => s.id === opts.newStatus);
      whatsApp = maybeNotifyStatusChange(
        svc,
        opts.newStatus,
        step?.label ?? opts.newStatus,
        opts.workshop,
        opts.profile,
        opts.workshop.autoWhatsAppOnStatus !== false,
      );
    }
  }

  return { whatsApp, notes };
}
