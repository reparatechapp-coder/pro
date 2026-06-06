import { useEffect, useState } from 'react';
import { useActiveProfile } from '../../profiles';
import { needsCsatReminder, sendCsatWhatsApp } from '../../lib/csatNotify';
import { getRepairOrder } from '../../services/orders';
import { getCustomer } from '../../services/customers';
import { loadWorkshopSettings } from '../../services/workshopSettings';
import { useAuth } from '../../context/AuthContext';
import type { ServiceOrder } from '../../types/order';

interface Props {
  order: ServiceOrder;
  orgId: string;
  onToast: (msg: string) => void;
}

export function OrderCsatBanner({ order, orgId, onToast }: Props) {
  const profile = useActiveProfile();
  const { organization } = useAuth();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!order.dbOrderId) {
        setVisible(false);
        return;
      }
      const ro = await getRepairOrder(order.dbOrderId);
      if (alive) setVisible(Boolean(ro && needsCsatReminder(ro)));
    })();
    return () => {
      alive = false;
    };
  }, [order.dbOrderId, order.feedbackRating]);

  if (!visible || !order.dbOrderId) return null;

  async function handleSend() {
    setBusy(true);
    try {
      const ro = await getRepairOrder(order.dbOrderId!);
      if (!ro) throw new Error('Orden no encontrada');
      const client = order.customerId ? await getCustomer(order.customerId) : null;
      const workshop = await loadWorkshopSettings(organization);
      const ok = await sendCsatWhatsApp(
        ro,
        orgId,
        profile,
        workshop,
        client
          ? {
              name: client.name,
              phone: client.phone,
              document: client.document,
              email: client.email,
            }
          : { name: order.clientName, phone: order.phone },
      );
      if (ok) onToast('Encuesta CSAT — WhatsApp abierto');
      else if (workshop.autoCsatWhatsApp === false) {
        onToast('Activa «Encuesta CSAT por WhatsApp» en Mi taller');
      } else {
        onToast('Indica el teléfono del cliente');
      }
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-violet-200 bg-violet-50/80 p-4">
      <p className="text-sm font-bold text-violet-900">Encuesta de satisfacción pendiente</p>
      <p className="mt-1 text-xs text-violet-800">
        El cliente ya confirmó la entrega pero aún no califica en el portal. Envíale el link por
        WhatsApp (estrellas 1–5).
      </p>
      <button type="button" className="rt-btn-secondary mt-3 text-sm" onClick={handleSend} disabled={busy}>
        Enviar encuesta por WhatsApp
      </button>
    </div>
  );
}
