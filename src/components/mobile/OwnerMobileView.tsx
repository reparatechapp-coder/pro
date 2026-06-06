import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { buildWorkboard } from '../../lib/workboard';
import { formatMoney } from '../../lib/orderMoney';
import { countSlaBreaches } from '../../lib/sla';
import { listOrgRepairOrders } from '../../services/orders';
import type { RepairOrder } from '../../types/database';
import { useActiveProfile, statusLabel } from '../../profiles';
import type { AppView } from '../../types/order';
import { SectionBanner } from '../layout/SectionBanner';
import { SectionShell } from '../layout/SectionShell';
import { ExecutiveKpiBoard } from '../dashboard/ExecutiveKpiBoard';

interface Props {
  onNavigate: (view: AppView) => void;
  onOpenOrder: (orderId: string) => void;
}

function formatOrderDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' });
}

function deviceLine(o: RepairOrder): string {
  const brand = o.device_brand
    ? o.device_brand.charAt(0).toUpperCase() + o.device_brand.slice(1)
    : '';
  return [brand, o.device_model].filter(Boolean).join(' ') || 'Sin equipo';
}

function statusTone(status: string): string {
  if (status === 'listo' || status === 'entregado') return 'rt-owner-order-btn__status--ok';
  if (status === 'esperando_repuesto' || status === 'esperando_aprobacion') {
    return 'rt-owner-order-btn__status--warn';
  }
  if (status === 'recepcion' || status === 'recibido') return '';
  return 'rt-owner-order-btn__status--alert';
}

export function OwnerMobileView({ onNavigate, onOpenOrder }: Props) {
  const { organization } = useAuth();
  const profile = useActiveProfile();
  const orgId = organization?.id ?? '';
  const [orders, setOrders] = useState<RepairOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orgId) return;
    void listOrgRepairOrders(orgId)
      .then(setOrders)
      .finally(() => setLoading(false));
  }, [orgId]);

  const board = useMemo(() => buildWorkboard(orders), [orders]);
  const slaBreaches = useMemo(() => countSlaBreaches(orders, profile.id), [orders, profile.id]);
  const today = useMemo(() => {
    const d = new Date().toISOString().slice(0, 10);
    return orders.filter((o) => o.created_at.startsWith(d)).length;
  }, [orders]);

  const recent = useMemo(
    () =>
      [...orders]
        .filter((o) => o.status !== 'entregado')
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
        .slice(0, 8),
    [orders],
  );

  if (loading) {
    return <div className="rt-card p-6 text-sm text-ink-500">Cargando resumen…</div>;
  }

  return (
    <SectionShell
      className="mx-auto max-w-lg"
      banner={
        <SectionBanner
          variant="panel"
          compact
          showDescOnMd
          eyebrow="App del dueño"
          profile={{ name: profile.name, icon: profile.icon }}
          title="Hoy en el taller"
          description="Resumen rápido para revisar el taller desde el móvil."
        />
      }
    >
      <ExecutiveKpiBoard
        groups={[
          {
            title: 'Indicadores de hoy',
            metrics: [
              { id: 'today', label: 'Órdenes hoy', value: String(today) },
              { id: 'active', label: 'Activas', value: String(board.activeCount) },
              {
                id: 'capital',
                label: 'Capital retenido',
                value: formatMoney(board.totalRetained),
                tone: 'amber',
                hint: `${board.activeCount} en proceso`,
              },
              {
                id: 'sla',
                label: 'SLA vencidos',
                value: String(slaBreaches),
                tone: slaBreaches > 0 ? 'rose' : 'emerald',
              },
            ],
          },
        ]}
      />

      <div className="rt-owner-shortcuts">
        <button
          type="button"
          className="rt-owner-shortcut rt-owner-shortcut--primary"
          onClick={() => onNavigate('tablero')}
        >
          <span>Tablero ejecutivo</span>
          <span className="rt-owner-shortcut__ico" aria-hidden="true">
            →
          </span>
        </button>
        <button
          type="button"
          className="rt-owner-shortcut"
          onClick={() => onNavigate('dashboard')}
        >
          <span>Panel financiero</span>
          <span className="rt-owner-shortcut__ico" aria-hidden="true">
            →
          </span>
        </button>
      </div>

      <section className="rt-owner-orders rt-card">
        <div className="rt-owner-orders__head">
          <h2 className="rt-owner-orders__title">Órdenes recientes</h2>
          <span className="rt-owner-orders__count">{recent.length} activas</span>
        </div>
        {recent.length === 0 ? (
          <p className="rt-owner-empty">No hay órdenes activas en este momento.</p>
        ) : (
          <ul className="rt-owner-orders__list">
            {recent.map((o, index) => (
              <li key={o.id} className="rt-owner-orders__item">
                <button
                  type="button"
                  className="rt-owner-order-btn"
                  onClick={() => onOpenOrder(o.id)}
                >
                  <span className="rt-owner-order-btn__index" aria-hidden="true">
                    {index + 1}
                  </span>
                  <span className="rt-owner-order-btn__main">
                    <span className="rt-owner-order-btn__top">
                      <span className="rt-owner-order-btn__num">#{o.order_number}</span>
                      <time className="rt-owner-order-btn__date" dateTime={o.updated_at}>
                        {formatOrderDate(o.updated_at)}
                      </time>
                    </span>
                    <span className="rt-owner-order-btn__device">{deviceLine(o)}</span>
                  </span>
                  <span
                    className={[
                      'rt-owner-order-btn__status',
                      statusTone(o.status),
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {statusLabel(profile, o.status)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </SectionShell>
  );
}
