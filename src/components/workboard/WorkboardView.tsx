import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { assignTechnician, listOrgRepairOrders, setOrderStatus } from '../../services/orders';
import { listCustomers } from '../../services/customers';
import { repairOrderToServiceOrder } from '../../lib/orderMapper';
import { maybeNotifyStatusChange } from '../../lib/statusNotify';
import { applyStatusMacros } from '../../lib/statusMacros';
import { daysSince } from '../../lib/workboard';
import { loadWorkshopSettings } from '../../services/workshopSettings';
import { DEFAULT_WORKSHOP } from '../../types/workshop';
import { buildPickupReminder, openWhatsApp } from '../../services/whatsapp';
import { needsCsatReminder } from '../../lib/csatNotify';
import { buildWorkboard, isActive, PRIORITY_META, type WorkboardRow } from '../../lib/workboard';
import { buildProductionBoard, statusesForProductionStage, type ProductionStageId } from '../../lib/productionBoard';
import { buildElectroSecondVisitSnapshot } from '../../lib/electroVisits';
import { buildBiciTestRideSnapshot } from '../../lib/biciTestRide';
import { buildCarRoadTestSnapshot } from '../../lib/carRoadTest';
import { canAccessProductionHome } from '../../lib/permissions';
import { useActiveProfile, statusLabel } from '../../profiles';
import type { Customer, RepairOrder, RepairOrderStatus } from '../../types/database';
import type { ServiceOrder } from '../../types/order';
import { computeSlaState } from '../../lib/sla';
import { SectionBanner } from '../layout/SectionBanner';
import { SectionShell } from '../layout/SectionShell';
import { SlaTimerBadge } from './SlaTimerBadge';
import { KanbanBoard } from './KanbanBoard';
import { WorkboardInsights } from './WorkboardInsights';
import { ProductionHero } from './ProductionHero';
import { ApprovalRecoveryPanel } from './ApprovalRecoveryPanel';
import { TechnicianAssignSelect } from './TechnicianAssignSelect';
import { subscribeBranchFilter } from '../../lib/branchFilter';
import {
  TECH_FILTER_ALL,
  TECH_FILTER_UNASSIGNED,
  buildTechnicianRoster,
  countByTechnician,
  filterOrdersByTechnician,
  isUnassigned,
} from '../../lib/technicians';

import { formatMoney } from '../../lib/orderMoney';
import { listDueMaintenanceContracts } from '../../services/maintenanceContracts';

interface Props {
  onOpen: (order: ServiceOrder) => void;
  onToast: (msg: string) => void;
}

export function WorkboardView({ onOpen, onToast }: Props) {
  const { organization, profile: authUser } = useAuth();
  const profile = useActiveProfile();
  const productionMode = canAccessProductionHome(authUser?.role);
  const [orders, setOrders] = useState<RepairOrder[]>([]);
  const [customers, setCustomers] = useState<Record<string, Customer>>({});
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'lista' | 'kanban'>(productionMode ? 'kanban' : 'lista');
  const [stageFilter, setStageFilter] = useState<ProductionStageId | null>(null);
  const [showIncompleteOnly, setShowIncompleteOnly] = useState(false);
  const [showSecondVisitOnly, setShowSecondVisitOnly] = useState(false);
  const [showTestRideOnly, setShowTestRideOnly] = useState(false);
  const [showRoadTestOnly, setShowRoadTestOnly] = useState(false);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [workshop, setWorkshop] = useState(DEFAULT_WORKSHOP);
  const [techFilter, setTechFilter] = useState(TECH_FILTER_ALL);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [maintenanceDue, setMaintenanceDue] = useState(0);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (!organization) return;
      setLoading(true);
      try {
        const [ords, custs, dueMaint] = await Promise.all([
          listOrgRepairOrders(organization.id),
          listCustomers(organization.id),
          listDueMaintenanceContracts(organization.id, 14),
        ]);
        if (!alive) return;
        setOrders(ords);
        setCustomers(Object.fromEntries(custs.map((c) => [c.id, c])));
        setMaintenanceDue(dueMaint.length);
      } catch (e) {
        onToast(e instanceof Error ? e.message : 'Error al cargar el tablero');
      } finally {
        if (alive) setLoading(false);
      }
    };
    void load();
    const unsub = subscribeBranchFilter(() => {
      if (alive) void load();
    });
    return () => {
      alive = false;
      unsub();
    };
  }, [organization, onToast]);

  useEffect(() => {
    if (!organization) return;
    loadWorkshopSettings(organization).then(setWorkshop).catch(() => undefined);
  }, [organization]);

  const roster = useMemo(
    () => buildTechnicianRoster(workshop.technicians, orders, authUser?.name),
    [workshop.technicians, orders, authUser?.name],
  );

  const filteredOrders = useMemo(
    () => filterOrdersByTechnician(orders, techFilter),
    [orders, techFilter],
  );

  const displayOrders = useMemo(() => {
    let list = filteredOrders;
    if (productionMode && showIncompleteOnly) {
      return list.filter((o) => o.status === 'recepcion_incompleta');
    }
    if (productionMode && showSecondVisitOnly && profile.id === 'electrodomesticos') {
      const ids = new Set(
        buildElectroSecondVisitSnapshot(list.filter(isActive)).orderIds,
      );
      return list.filter((o) => ids.has(o.id));
    }
    if (productionMode && showTestRideOnly && profile.id === 'taller-vehiculos') {
      const ids = new Set(buildBiciTestRideSnapshot(list.filter(isActive)).orderIds);
      return list.filter((o) => ids.has(o.id));
    }
    if (productionMode && showRoadTestOnly && profile.id === 'taller-vehiculos') {
      const ids = new Set(buildCarRoadTestSnapshot(list.filter(isActive)).orderIds);
      return list.filter((o) => ids.has(o.id));
    }
    if (productionMode && stageFilter) {
      const statuses = statusesForProductionStage(stageFilter);
      list = list.filter((o) => statuses.includes(o.status));
    } else if (productionMode) {
      list = list.filter((o) => o.status !== 'recepcion_incompleta');
    }
    return list;
  }, [filteredOrders, productionMode, stageFilter, showIncompleteOnly, showSecondVisitOnly, showTestRideOnly, showRoadTestOnly, profile.id]);

  const board = useMemo(() => buildWorkboard(filteredOrders), [filteredOrders]);
  const production = useMemo(
    () => buildProductionBoard(filteredOrders, profile.id),
    [filteredOrders, profile.id],
  );

  const displayRows = useMemo(() => {
    const ids = new Set(displayOrders.map((o) => o.id));
    return board.rows.filter((r) => ids.has(r.order.id));
  }, [board.rows, displayOrders]);

  const unassignedActive = useMemo(
    () => board.rows.filter((r) => isUnassigned(r.order)).length,
    [board.rows],
  );

  const csatPending = useMemo(() => orders.filter((o) => needsCsatReminder(o)), [orders]);

  const pickupDays = workshop.pickupReminderDays ?? 15;

  const pickupStale = useMemo(
    () =>
      orders.filter(
        (o) => o.status === 'listo' && !o.closed_at && daysSince(o.updated_at) >= pickupDays,
      ),
    [orders, pickupDays],
  );

  function openOrder(o: RepairOrder) {
    const client = customers[o.customer_id];
    onOpen(
      repairOrderToServiceOrder(
        o,
        client && { name: client.name, phone: client.phone, document: client.document, email: client.email },
      ),
    );
  }

  function openRow(row: WorkboardRow) {
    openOrder(row.order);
  }

  async function handleAssign(orderId: string, technician: string) {
    if (!organization) return;
    const prev = orders;
    const now = new Date().toISOString();
    setAssigningId(orderId);
    setOrders((list) =>
      list.map((o) =>
        o.id === orderId
          ? { ...o, assigned_technician: technician.trim() || null, updated_at: now }
          : o,
      ),
    );
    try {
      await assignTechnician(orderId, technician, {
        organizationId: organization.id,
        userId: authUser?.id ?? null,
      });
      const label = technician.trim() || 'Sin asignar';
      onToast(`#${prev.find((o) => o.id === orderId)?.order_number ?? ''} → ${label}`);
    } catch (e) {
      setOrders(prev);
      onToast(e instanceof Error ? e.message : 'No se pudo asignar');
    } finally {
      setAssigningId(null);
    }
  }

  async function moveOrder(orderId: string, flowId: string, label: string) {
    if (!organization) return;
    const target = orders.find((o) => o.id === orderId);
    if (!target || target.status === flowId) return;
    const prev = orders;
    const now = new Date().toISOString();
    setMovingId(orderId);
    setOrders((list) =>
      list.map((o) =>
        o.id === orderId ? { ...o, status: flowId as RepairOrderStatus, updated_at: now } : o,
      ),
    );
    try {
      await setOrderStatus(orderId, flowId as RepairOrderStatus, {
        organizationId: organization.id,
        userId: authUser?.id ?? null,
        label,
      });
      const macroResult = await applyStatusMacros({
        orderId,
        newStatus: flowId as RepairOrderStatus,
        organizationId: organization.id,
        userId: authUser?.id ?? null,
        workshop,
        profile,
        macros: workshop.statusMacros ?? [],
      });
      const svc = repairOrderToServiceOrder(
        { ...target, status: flowId as RepairOrderStatus },
        customers[target.customer_id],
      );
      const wa =
        macroResult.whatsApp ||
        maybeNotifyStatusChange(
          svc,
          flowId,
          label,
          workshop,
          profile,
          workshop.autoWhatsAppOnStatus !== false,
        );
      onToast(
        wa ? `#${target.order_number} → ${label} · WhatsApp abierto` : `#${target.order_number} → ${label}`,
      );
    } catch (e) {
      setOrders(prev);
      onToast(e instanceof Error ? e.message : 'No se pudo cambiar el estado');
    } finally {
      setMovingId(null);
    }
  }

  function deviceLabel(o: RepairOrder): string {
    const b = o.device_brand ? o.device_brand.charAt(0).toUpperCase() + o.device_brand.slice(1) : '';
    return [b, o.device_model].filter(Boolean).join(' ') || `${profile.assetNoun}`;
  }

  if (loading) {
    return (
      <div className="rt-card p-8 text-center text-sm text-ink-500">
        Cargando {productionMode ? 'producción' : 'tablero'}…
      </div>
    );
  }

  return (
    <SectionShell
      banner={
        productionMode ? undefined : (
          <SectionBanner
            variant="tablero"
            compact
            showDescOnMd
            eyebrow="Tablero ejecutivo"
            profile={{ name: profile.name, icon: profile.icon }}
            title="¿Dónde está atascado tu dinero?"
            description={
              <>
                {board.activeCount} {profile.assetNounPlural} activos · capital inmovilizado{' '}
                <strong>{formatMoney(board.totalRetained)}</strong>
              </>
            }
          />
        )
      }
    >
      {productionMode ? (
        <ProductionHero
          snapshot={production}
          activeStage={stageFilter}
          onStageClick={(id) => {
            setShowIncompleteOnly(false);
            setShowSecondVisitOnly(false);
            setShowTestRideOnly(false);
            setShowRoadTestOnly(false);
            setStageFilter((prev) => (prev === id ? null : id));
            setView('kanban');
          }}
          onClearStage={() => {
            setStageFilter(null);
            setShowIncompleteOnly(false);
            setShowSecondVisitOnly(false);
            setShowTestRideOnly(false);
            setShowRoadTestOnly(false);
          }}
          onIncompleteClick={() => {
            setStageFilter(null);
            setShowIncompleteOnly(true);
            setShowSecondVisitOnly(false);
            setShowTestRideOnly(false);
            setShowRoadTestOnly(false);
            setView('lista');
          }}
          showSecondVisits={profile.id === 'electrodomesticos'}
          onSecondVisitClick={() => {
            setStageFilter(null);
            setShowIncompleteOnly(false);
            setShowSecondVisitOnly(true);
            setShowTestRideOnly(false);
            setShowRoadTestOnly(false);
            setView('lista');
          }}
          showTestRides={profile.id === 'taller-vehiculos'}
          onTestRideClick={() => {
            setStageFilter(null);
            setShowIncompleteOnly(false);
            setShowSecondVisitOnly(false);
            setShowTestRideOnly(true);
            setShowRoadTestOnly(false);
            setView('lista');
          }}
          showRoadTests={profile.id === 'taller-vehiculos'}
          onRoadTestClick={() => {
            setStageFilter(null);
            setShowIncompleteOnly(false);
            setShowSecondVisitOnly(false);
            setShowTestRideOnly(false);
            setShowRoadTestOnly(true);
            setView('lista');
          }}
        />
      ) : (
        <WorkboardInsights
          board={board}
          profile={profile}
          csatPending={csatPending.length}
          maintenanceDue={maintenanceDue}
        />
      )}

      {productionMode && (
        <ApprovalRecoveryPanel orders={filteredOrders} customers={customers} onToast={onToast} />
      )}

      {pickupStale.length > 0 && (
        <section className="rt-card border-amber-200 bg-amber-50/50 p-5">
          <h2 className="rt-section-title text-amber-900">
            Recogida pendiente (+{pickupDays} días listo)
          </h2>
          <p className="mt-1 text-sm text-amber-800">
            {pickupStale.length} {profile.assetNounPlural} listos sin recoger. Envía recordatorio por WhatsApp.
          </p>
          <ul className="mt-3 space-y-2">
            {pickupStale.slice(0, 8).map((o) => {
              const client = customers[o.customer_id];
              const days = daysSince(o.updated_at);
              return (
                <li
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-sm"
                >
                  <span>
                    <strong>#{o.order_number}</strong> {client?.name ?? '—'} · {days}d
                  </span>
                  <button
                    type="button"
                    className="rt-btn-secondary text-xs"
                    onClick={() => {
                      if (!client?.phone) {
                        onToast('Sin teléfono del cliente');
                        return;
                      }
                      const svc = repairOrderToServiceOrder(o, client);
                      openWhatsApp(
                        client.phone,
                        buildPickupReminder(svc, o.share_token ?? undefined, days, workshop),
                      );
                      onToast('Recordatorio de recogida — WhatsApp');
                    }}
                  >
                    Recordar por WhatsApp
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="rt-card wb-orders wb-orders__table">
        <header className="wb-orders__toolbar">
          <div className="wb-orders__toolbar-main">
            <span className="wb-orders__bar" aria-hidden="true" />
            <div>
              <h2 className="wb-orders__toolbar-title">Asignación de técnicos</h2>
              <p className="wb-orders__toolbar-hint">
                Filtra y asigna · equipo en <strong>Mi taller</strong>
              </p>
            </div>
          </div>
          <select
            className="rt-input wb-orders__filter"
            value={techFilter}
            onChange={(e) => setTechFilter(e.target.value)}
          >
            <option value={TECH_FILTER_ALL}>Todos los técnicos</option>
            <option value={TECH_FILTER_UNASSIGNED}>Sin asignar ({unassignedActive})</option>
            {roster.map((name) => (
              <option key={name} value={name}>
                {name} ({countByTechnician(orders.filter(isActive), name)} activas)
              </option>
            ))}
          </select>
        </header>

        <div className="wb-orders__viewbar">
          <h3 className="wb-orders__view-title">
            {productionMode
              ? stageFilter
                ? `Kanban — ${production.stages.find((s) => s.id === stageFilter)?.label ?? ''}`
                : showIncompleteOnly
                  ? 'Recepción incompleta'
                  : showSecondVisitOnly
                    ? 'Segunda visita pendiente'
                    : showTestRideOnly
                      ? 'Test ride pendiente'
                      : showRoadTestOnly
                      ? 'Prueba ruta / manejo pendiente'
                        : 'Mesa Kanban'
              : view === 'lista'
                ? 'Órdenes activas por prioridad'
                : 'Tablero Kanban'}
          </h3>
          <div className="wb-orders__toggle" role="group" aria-label="Vista del tablero">
            <button
              type="button"
              onClick={() => setView('lista')}
              className={`wb-orders__toggle-btn${view === 'lista' ? ' wb-orders__toggle-btn--on' : ''}`}
            >
              ☰ Lista
            </button>
            <button
              type="button"
              onClick={() => setView('kanban')}
              className={`wb-orders__toggle-btn${view === 'kanban' ? ' wb-orders__toggle-btn--on' : ''}`}
            >
              ▦ Kanban
            </button>
          </div>
        </div>

        {view === 'kanban' ? (
          <div className="wb-orders__kanban">
            <KanbanBoard
              orders={displayOrders}
              customers={customers}
              profile={profile}
              roster={roster}
              busyId={movingId}
              assigningId={assigningId}
              productionMode={productionMode}
              onMove={moveOrder}
              onOpen={openOrder}
              onAssign={handleAssign}
              onToast={onToast}
            />
          </div>
        ) : displayRows.length === 0 && !showIncompleteOnly && !showSecondVisitOnly && !showTestRideOnly && !showRoadTestOnly ? (
          <p className="wb-orders__empty">No hay órdenes activas.</p>
        ) : (
          <>
            <div className="wb-orders__head">
              <span>Orden</span>
              <span>Cliente</span>
              <span>{profile.assetNoun}</span>
              <span>Técnico</span>
              <span>Estado</span>
              <span>SLA</span>
              <span>Días</span>
              <span>Prioridad</span>
            </div>
            <ul className="wb-orders__rows">
              {displayRows.map((row) => {
                const pr = PRIORITY_META[row.priority];
                const client = customers[row.order.customer_id];
                const sla = computeSlaState(row.order, profile.id);
                const priorityClass =
                  row.priority === 'critico'
                    ? 'wb-orders__row--critico'
                    : row.priority === 'atencion'
                      ? 'wb-orders__row--atencion'
                      : 'wb-orders__row--normal';
                const dotClass =
                  row.priority === 'critico'
                    ? 'wb-orders__priority-dot--critico'
                    : row.priority === 'atencion'
                      ? 'wb-orders__priority-dot--atencion'
                      : 'wb-orders__priority-dot--normal';
                return (
                  <li key={row.order.id}>
                    <div className={`wb-orders__row ${priorityClass}`}>
                      <button type="button" onClick={() => openRow(row)} className="wb-orders__cell-link">
                        <span className="wb-orders__order">#{row.order.order_number}</span>
                        <span className="wb-orders__client">{client?.name ?? '—'}</span>
                        <span className="wb-orders__device">{deviceLabel(row.order)}</span>
                      </button>
                      <TechnicianAssignSelect
                        order={row.order}
                        roster={roster}
                        disabled={assigningId === row.order.id}
                        compact
                        onAssign={handleAssign}
                      />
                      <button
                        type="button"
                        onClick={() => openRow(row)}
                        className="wb-orders__status"
                      >
                        {statusLabel(profile, row.order.status)}
                      </button>
                      <span className="hidden sm:inline">
                        {sla ? (
                          <SlaTimerBadge sla={sla} />
                        ) : (
                          <span className="wb-orders__sla-empty">—</span>
                        )}
                      </span>
                      <button type="button" onClick={() => openRow(row)} className="wb-orders__days">
                        {row.daysStopped}d
                      </button>
                      <button type="button" onClick={() => openRow(row)} className="wb-orders__priority">
                        <span className={`wb-orders__priority-dot ${dotClass}`} />
                        <span className="wb-orders__priority-lbl">{pr.label}</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
    </SectionShell>
  );
}
