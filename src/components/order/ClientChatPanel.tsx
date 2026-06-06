import { useEffect, useState } from 'react';
import type { ServiceOrder } from '../../types/order';
import { ensureShare } from '../../services/diagnosis';
import { getRepairOrder } from '../../services/orders';
import { buildPickupReminder, openWhatsApp, portalUrl } from '../../services/whatsapp';
import { ChatThread } from '../chat/ChatThread';

interface Props {
  order: ServiceOrder;
  orgId: string;
  onToast: (msg: string) => void;
}

export function ClientChatPanel({ order, orgId, onToast }: Props) {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!order.dbOrderId) {
        setLoading(false);
        return;
      }
      try {
        const ro = await getRepairOrder(order.dbOrderId);
        if (!ro) return;
        const t = await ensureShare(ro, orgId);
        if (alive) setToken(t);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [order.dbOrderId, orgId]);

  if (!order.dbOrderId) {
    return (
      <div className="rt-card p-6 text-center text-sm text-ink-500">
        Guarda la orden en la pestaña <strong>Datos</strong> para chatear con el cliente.
      </div>
    );
  }

  if (loading) {
    return <div className="rt-card p-6 text-center text-sm text-ink-400">Activando chat…</div>;
  }

  if (!token) {
    return (
      <div className="rt-card p-6 text-center text-sm text-ink-500">
        No se pudo activar el chat. Intenta de nuevo.
      </div>
    );
  }

  const link = portalUrl(token);

  function copyLink() {
    void navigator.clipboard?.writeText(link).then(
      () => onToast('Enlace del portal copiado'),
      () => onToast('No se pudo copiar'),
    );
  }

  return (
    <div className="space-y-4">
      <div className="rt-card p-5">
        <div className="flex items-center justify-between">
          <p className="rt-eyebrow">Portal del cliente</p>
          <span className="text-[11px] font-semibold text-ink-400">Comparte este enlace</span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <code className="flex-1 truncate rounded-lg bg-ink-50 px-3 py-2 text-xs text-ink-600">{link}</code>
          <button type="button" className="rt-btn-secondary" onClick={copyLink}>
            Copiar
          </button>
          <button
            type="button"
            className="rt-btn-secondary"
            onClick={() => openWhatsApp(order.phone, `Sigue tu reparación y escríbenos aquí:\n${link}`)}
            disabled={!order.phone.trim()}
          >
            Enviar por WhatsApp
          </button>
          {order.status === 'listo' && (
            <button
              type="button"
              className="rt-btn-secondary"
              onClick={() => openWhatsApp(order.phone, buildPickupReminder(order, token))}
              disabled={!order.phone.trim()}
            >
              Recordar recogida
            </button>
          )}
        </div>
      </div>

      <div className="rt-card p-5">
        <div className="flex items-center justify-between">
          <h3 className="rt-section-title">Chat con el cliente</h3>
          <span className="text-[11px] font-semibold text-ink-400">El cliente lo ve en su portal</span>
        </div>
        <div className="mt-3">
          <ChatThread token={token} self="shop" placeholder="Escribe al cliente…" />
        </div>
      </div>
    </div>
  );
}
