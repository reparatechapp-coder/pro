import { useEffect, useState } from 'react';
import { listOrderEvents } from '../../services/audit';
import { EVENT_LABELS, type OrderEvent } from '../../types/audit';

interface Props {
  organizationId: string;
  orderId: string | undefined;
}

export function OrderEventTimeline({ organizationId, orderId }: Props) {
  const [events, setEvents] = useState<OrderEvent[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!orderId || !organizationId) {
      setEvents([]);
      return;
    }
    setLoading(true);
    listOrderEvents(organizationId, orderId)
      .then(setEvents)
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, [organizationId, orderId]);

  if (!orderId) return null;

  return (
    <section className="rt-card p-4">
      <h3 className="rt-section-title mb-3">
        <span>📜</span> Auditoría de la orden
      </h3>
      {loading && <p className="text-sm text-gray-500">Cargando historial…</p>}
      {!loading && events.length === 0 && (
        <p className="text-sm text-gray-500">Sin eventos registrados aún.</p>
      )}
      <ul className="max-h-48 space-y-2 overflow-y-auto">
        {events.map((e) => (
          <li
            key={e.id}
            className="rounded-lg border border-gray-100 px-3 py-2 text-sm dark:border-surface-border"
          >
            <div className="flex justify-between gap-2">
              <span className="font-bold text-accent-blue">
                {EVENT_LABELS[e.event_type] ?? e.event_type}
              </span>
              <span className="shrink-0 text-[10px] text-gray-400">
                {new Date(e.created_at).toLocaleString('es-CO')}
              </span>
            </div>
            {e.description && <p className="text-xs text-gray-500">{e.description}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
