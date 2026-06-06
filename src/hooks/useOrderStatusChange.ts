import { useEffect, useState } from 'react';
import type { ServiceOrder } from '../types/order';
import type { RepairOrderStatus } from '../types/database';
import { useActiveProfile } from '../profiles';
import { useAuth } from '../context/AuthContext';
import { setOrderStatus, getRepairOrder } from '../services/orders';
import { getCustomer } from '../services/customers';
import { loadWorkshopSettings } from '../services/workshopSettings';
import { DEFAULT_WORKSHOP, type WorkshopSettings } from '../types/workshop';
import { needsCsatReminder, sendCsatWhatsApp } from '../lib/csatNotify';
import { applyStatusMacros } from '../lib/statusMacros';
import { buildStatusMessage, openWhatsApp } from '../services/whatsapp';
import { statusFromFlowId } from '../components/common/StatusStepper';

export function useOrderStatusChange(
  order: ServiceOrder,
  orgId: string,
  userId: string | null,
  onToast: (msg: string) => void,
  onStatusChange: (patch: Partial<ServiceOrder>) => void,
) {
  const profile = useActiveProfile();
  const { organization } = useAuth();
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);
  const [workshop, setWorkshop] = useState<WorkshopSettings>(DEFAULT_WORKSHOP);

  useEffect(() => {
    loadWorkshopSettings(organization)
      .then((w) => {
        setWorkshop(w);
        setNotify(w.autoWhatsAppOnStatus !== false);
      })
      .catch(() => undefined);
  }, [organization]);

  async function changeTo(flowId: string, label: string, currentFlowId: string) {
    if (!order.dbOrderId || flowId === currentFlowId || busy) return;
    setBusy(true);
    try {
      await setOrderStatus(order.dbOrderId, flowId as RepairOrderStatus, {
        organizationId: orgId,
        userId,
        label,
      });
      onStatusChange({ status: statusFromFlowId(flowId) });
      const macroResult = await applyStatusMacros({
        orderId: order.dbOrderId,
        newStatus: flowId as RepairOrderStatus,
        organizationId: orgId,
        userId,
        workshop,
        profile,
        macros: workshop.statusMacros ?? [],
      });
      const ro = await getRepairOrder(order.dbOrderId);
      let csatSent = false;
      if (flowId === 'entregado' && ro && needsCsatReminder(ro)) {
        const client = order.customerId ? await getCustomer(order.customerId) : null;
        csatSent = await sendCsatWhatsApp(
          ro,
          orgId,
          profile,
          workshop,
          client
            ? { name: client.name, phone: client.phone, document: client.document, email: client.email }
            : { name: order.clientName, phone: order.phone },
        );
      }
      if (!macroResult.whatsApp && notify && order.phone.trim() && flowId !== 'entregado') {
        openWhatsApp(order.phone, buildStatusMessage(order, flowId, label, workshop, profile));
        onToast(`Estado: ${label} · WhatsApp abierto`);
      } else if (csatSent) {
        onToast(`Estado: ${label} · Encuesta CSAT por WhatsApp`);
      } else if (notify && flowId === 'entregado' && order.phone.trim()) {
        openWhatsApp(order.phone, buildStatusMessage(order, flowId, label, workshop, profile));
        onToast(`Estado: ${label} · WhatsApp (garantía) abierto`);
      } else {
        onToast(`Estado actualizado: ${label}`);
      }
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error al cambiar estado');
    } finally {
      setBusy(false);
    }
  }

  return { profile, notify, setNotify, busy, changeTo };
}
