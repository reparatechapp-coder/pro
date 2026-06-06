import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { normalizeRole } from '../../lib/permissions';
import { formatCurrency, calcFinancials } from '../../data/catalog';
import { repairOrderToServiceOrder } from '../../lib/orderMapper';
import { isActive } from '../../lib/workboard';
import { formatMoney } from '../../lib/orderMoney';
import { useActiveProfile, statusLabel } from '../../profiles';
import { SectionBanner } from '../layout/SectionBanner';
import { SectionShell } from '../layout/SectionShell';
import { getCustomerWithHistory, listCustomers } from '../../services/customers';
import { listOrgRepairOrders } from '../../services/orders';
import type { Customer, RepairOrder } from '../../types/database';
import type { ServiceOrder } from '../../types/order';

interface Props {
  legacyOrders: ServiceOrder[];
  onOpen: (order: ServiceOrder) => void;
}

type StatusFilter = 'all' | 'active' | 'delivered' | 'reception_pending' | 'diagnosis_pending' | 'assigned_active';

const STATUS_BADGE: Record<string, string> = {
  recepcion_incompleta: 'ord-badge ord-badge--warn',
  recepcion: 'ord-badge ord-badge--sky',
  diagnostico: 'ord-badge ord-badge--violet',
  esperando_aprobacion: 'ord-badge ord-badge--warn',
  esperando_repuesto: 'ord-badge ord-badge--warn',
  en_reparacion: 'ord-badge ord-badge--sky',
  control_calidad: 'ord-badge ord-badge--violet',
  listo: 'ord-badge ord-badge--ok',
  entregado: 'ord-badge ord-badge--ink',
};

function deviceLabel(o: RepairOrder, assetNoun: string): string {
  const b = o.device_brand ? o.device_brand.charAt(0).toUpperCase() + o.device_brand.slice(1) : '';
  return [b, o.device_model].filter(Boolean).join(' ') || assetNoun;
}

export function SavedOrdersView({ legacyOrders, onOpen }: Props) {
  const { organization, profile: authProfile } = useAuth();
  const profile = useActiveProfile();
  const isWorker = normalizeRole(authProfile?.role) === 'worker';
  const [dbOrders, setDbOrders] = useState<RepairOrder[]>([]);
  const [customers, setCustomers] = useState<Record<string, Customer>>({});
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(isWorker ? 'assigned_active' : 'all');

  useEffect(() => {
    if (!organization?.id) return;
    let alive = true;
    setLoading(true);
    Promise.all([listOrgRepairOrders(organization.id), listCustomers(organization.id)])
      .then(([orders, custs]) => {
        if (!alive) return;
        setDbOrders(orders);
        setCustomers(Object.fromEntries(custs.map((c) => [c.id, c])));
      })
      .catch(() => {
        if (alive) setDbOrders([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [organization?.id]);

  async function openDbOrder(ro: RepairOrder) {
    const detail = await getCustomerWithHistory(ro.customer_id);
    const mapped = repairOrderToServiceOrder(ro, detail ?? undefined);
    if (detail) {
      mapped.clientName = detail.name;
      mapped.phone = detail.phone;
      mapped.document = detail.document;
      mapped.email = detail.email;
      const dev = detail.devices.find((d) => d.id === ro.device_id);
      if (dev) {
        mapped.brand = dev.brand;
        mapped.model = dev.model;
        mapped.imei = dev.imei;
      }
    }
    onOpen(mapped);
  }

  const legacyOnly = useMemo(
    () =>
      legacyOrders.filter(
        (l) => !l.dbOrderId && !dbOrders.some((d) => d.order_number === l.orderNumber),
      ),
    [legacyOrders, dbOrders],
  );

  const kpis = useMemo(() => {
    const active = dbOrders.filter(isActive).length;
    const delivered = dbOrders.filter((o) => o.status === 'entregado' || o.closed_at).length;
    const receptionPending = dbOrders.filter((o) => !o.reception_completed_at).length;
    const diagnosisPending = dbOrders.filter(
      (o) => o.status === 'recepcion' && Boolean(o.reception_completed_at),
    ).length;
    return {
      total: dbOrders.length,
      active,
      delivered,
      receptionPending,
      diagnosisPending,
    };
  }, [dbOrders]);

  const filteredDb = useMemo(() => {
    const q = query.trim().toLowerCase();
    const me = (authProfile?.name ?? '').trim().toLowerCase();
    return dbOrders
      .filter((o) => {
        if (statusFilter === 'active' && !isActive(o)) return false;
        if (statusFilter === 'assigned_active') {
          if (!isActive(o)) return false;
          const tech = (o.assigned_technician || o.diagnosis_technician || '').trim().toLowerCase();
          if (me && tech !== me) return false;
        }
        if (statusFilter === 'delivered' && o.status !== 'entregado' && !o.closed_at) return false;
        if (statusFilter === 'reception_pending' && o.reception_completed_at) return false;
        if (
          statusFilter === 'diagnosis_pending' &&
          !(o.status === 'recepcion' && o.reception_completed_at)
        ) {
          return false;
        }
        if (!q) return true;
        const client = customers[o.customer_id];
        const haystack = [
          o.order_number,
          client?.name,
          client?.phone,
          o.device_brand,
          o.device_model,
          o.failure_reported,
          statusLabel(profile, o.status),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }, [dbOrders, query, statusFilter, customers, profile, authProfile?.name]);

  const filteredLegacy = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (statusFilter === 'reception_pending' || statusFilter === 'diagnosis_pending' || statusFilter === 'assigned_active') {
      return [];
    }
    return legacyOnly.filter((o) => {
      if (statusFilter === 'active') return true;
      if (statusFilter === 'delivered') return false;
      if (!q) return true;
      const haystack = [o.orderNumber, o.clientName, o.brand, o.model].filter(Boolean).join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }, [legacyOnly, query, statusFilter]);

  const shownCount = filteredDb.length + filteredLegacy.length;

  if (loading && dbOrders.length === 0 && legacyOnly.length === 0) {
    return (
      <SectionShell
        banner={
          <SectionBanner
            variant="ordenes"
            compact
            showDescOnMd
            eyebrow="Base de datos"
            profile={{ name: profile.name, icon: profile.icon }}
            title="Órdenes guardadas"
            description="Historial completo con fotos, firma, PDF y auditoría."
          />
        }
      >
        <div className="rt-card ord-panel">
          <p className="ord-empty">Cargando órdenes…</p>
        </div>
      </SectionShell>
    );
  }

  if (dbOrders.length === 0 && legacyOnly.length === 0) {
    return (
      <SectionShell
        banner={
          <SectionBanner
            variant="ordenes"
            compact
            showDescOnMd
            eyebrow="Base de datos"
            profile={{ name: profile.name, icon: profile.icon }}
            title="Órdenes guardadas"
            description="Historial completo con fotos, firma, PDF y auditoría."
          />
        }
      >
        <div className="rt-card ord-panel">
          <div className="ord-empty ord-empty--hero">
            <span className="ord-empty__ico" aria-hidden="true">
              📁
            </span>
            <h2 className="ord-empty__title">Sin órdenes guardadas</h2>
            <p className="ord-empty__sub">
              Crea una orden y finaliza la recepción. Aparecerá aquí con historial completo.
            </p>
          </div>
        </div>
      </SectionShell>
    );
  }

  return (
    <SectionShell
      banner={
        <SectionBanner
          variant="ordenes"
          compact
          showDescOnMd
          eyebrow={isWorker ? 'Mi trabajo' : 'Base de datos'}
          profile={{ name: profile.name, icon: profile.icon }}
          title={isWorker ? 'Órdenes asignadas' : `Órdenes guardadas · ${dbOrders.length}`}
          description={
            isWorker
              ? 'Equipos activos asignados a ti — abre una orden para continuar.'
              : 'Abre una orden para ver fotos, firma, PDF y auditoría.'
          }
        />
      }
    >
      <section className="rt-card ord-panel">
        <header className="ord-head">
          <div className="ord-head-main">
            <span className="ord-bar" aria-hidden="true" />
            <div>
              <h2 className="ord-title">Historial de órdenes</h2>
              <p className="ord-hint">Busca por número, cliente o equipo · clic para abrir ficha</p>
            </div>
          </div>
          <span className="ord-meta">{shownCount} visibles</span>
        </header>

        <div className="ord-kpis">
          <div className="ord-kpi">
            <span className="ord-kpi__val">{kpis.total}</span>
            <span className="ord-kpi__lbl">Total</span>
          </div>
          <div className="ord-kpi">
            <span className="ord-kpi__val">{kpis.active}</span>
            <span className="ord-kpi__lbl">Activas</span>
          </div>
          <div className="ord-kpi">
            <span className="ord-kpi__val">{kpis.delivered}</span>
            <span className="ord-kpi__lbl">Entregadas</span>
          </div>
          <div className="ord-kpi">
            <span className="ord-kpi__val">{kpis.receptionPending}</span>
            <span className="ord-kpi__lbl">Sin recepción</span>
          </div>
          <div className="ord-kpi">
            <span className="ord-kpi__val">{kpis.diagnosisPending}</span>
            <span className="ord-kpi__lbl">Pend. diagnóstico</span>
          </div>
        </div>

        <div className="ord-toolbar">
          <div className="ord-search">
            <span className="ord-search-ico" aria-hidden="true">
              ⌕
            </span>
            <input
              type="search"
              className="rt-input w-full"
              placeholder="Buscar #orden, cliente, equipo…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Buscar órdenes"
            />
          </div>
          <div className="ord-filters" role="group" aria-label="Filtrar por estado">
            {(
              isWorker
                ? ([
                    ['assigned_active', 'Mis asignadas'],
                    ['active', 'Activas'],
                    ['all', 'Todas'],
                  ] as const)
                : ([
                    ['all', 'Todas'],
                    ['active', 'Activas'],
                    ['delivered', 'Entregadas'],
                    ['reception_pending', 'Sin recepción'],
                    ['diagnosis_pending', 'Pendientes'],
                  ] as const)
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`ord-filter-btn${statusFilter === id ? ' ord-filter-btn--on' : ''}`}
                onClick={() => setStatusFilter(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="ord-toolbar-meta">
            {shownCount} de {dbOrders.length + legacyOnly.length}
            {query.trim() ? ` · «${query.trim()}»` : ''}
          </p>
        </div>

        <div className="ord-table-head">
          <span>#</span>
          <span>Cliente</span>
          <span>{profile.assetNoun}</span>
          <span>Estado</span>
          <span>Valor</span>
          <span>Fecha</span>
          <span />
        </div>

        {shownCount === 0 ? (
          <p className="ord-empty">Ninguna orden coincide con los filtros.</p>
        ) : (
          <div className="ord-rows">
            {filteredDb.map((ro) => {
              const client = customers[ro.customer_id];
              const badge = STATUS_BADGE[ro.status] ?? 'ord-badge ord-badge--ink';
              const noReception = !ro.reception_completed_at;
              return (
                <button
                  key={ro.id}
                  type="button"
                  className={`ord-row${noReception ? ' ord-row--no-reception' : ''}`}
                  onClick={() => void openDbOrder(ro)}
                >
                  <span className="ord-num">#{ro.order_number}</span>
                  <span className="ord-client" title={client?.name}>
                    {client?.name ?? '—'}
                  </span>
                  <span className="ord-device">{deviceLabel(ro, profile.assetNoun)}</span>
                  <span className="ord-status">
                    <span className={badge}>{statusLabel(profile, ro.status)}</span>
                  </span>
                  <span className="ord-money">{formatMoney(ro.estimated_cost)}</span>
                  <span className="ord-date">
                    {new Date(ro.created_at).toLocaleDateString('es-CO', {
                      day: '2-digit',
                      month: 'short',
                    })}
                  </span>
                  <span className="ord-date hidden md:inline">
                    {noReception ? '⚠' : '→'}
                  </span>
                  <div className="ord-row__mobile-meta">
                    <span>{deviceLabel(ro, profile.assetNoun)}</span>
                    <span className={badge}>{statusLabel(profile, ro.status)}</span>
                    <span>{formatMoney(ro.estimated_cost)}</span>
                  </div>
                </button>
              );
            })}

            {filteredLegacy.length > 0 && (
              <>
                {filteredDb.length > 0 && (
                  <div className="ord-section-label">Solo en este dispositivo (legacy)</div>
                )}
                {filteredLegacy.map((o) => {
                  const { pending, total } = calcFinancials(o);
                  return (
                    <button
                      key={o.orderNumber}
                      type="button"
                      className="ord-row ord-row--legacy"
                      onClick={() => onOpen(o)}
                    >
                      <span className="ord-num">#{o.orderNumber}</span>
                      <span className="ord-client">{o.clientName || 'Sin cliente'}</span>
                      <span className="ord-device">
                        {[o.brand, o.model].filter(Boolean).join(' ') || profile.assetNoun}
                      </span>
                      <span className="ord-status">
                        <span className="ord-badge ord-badge--legacy">LOCAL</span>
                      </span>
                      <span className="ord-money">{formatCurrency(total)}</span>
                      <span className="ord-date">{formatCurrency(pending)} pend.</span>
                      <span />
                      <div className="ord-row__mobile-meta">
                        <span>{o.clientName || 'Sin cliente'}</span>
                        <span>LOCAL · {formatCurrency(pending)} pend.</span>
                      </div>
                    </button>
                  );
                })}
              </>
            )}
          </div>
        )}
      </section>
    </SectionShell>
  );
}
