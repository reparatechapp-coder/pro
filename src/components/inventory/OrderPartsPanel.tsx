import { useCallback, useEffect, useMemo, useState } from 'react';
import { useActiveProfile } from '../../profiles';
import { profileInventory } from '../../profiles/inventory';
import { profileFinance } from '../../profiles/finance';
import { catalogOptionGroups, filterPartsForProfile } from '../../lib/inventoryProfile';
import { formatMoney } from '../../lib/orderMoney';
import { listInventoryParts } from '../../services/inventoryParts';
import { listInventorySections } from '../../services/inventorySections';
import {
  addOrderPartRequest,
  listOrderPartRequests,
  setOrderPartStatus,
} from '../../services/orderPartRequests';
import { setOrderStatus } from '../../services/orders';
import type { InventoryPart, InventorySection } from '../../types/inventory';
import { ORDER_PART_STATUS_LABELS, type OrderPartRequest, type OrderPartStatus } from '../../types/inventory';
import type { ServiceOrder } from '../../types/order';

const FLOW: OrderPartStatus[] = ['por_comprar', 'pedido', 'recibido', 'instalado'];

interface Props {
  order: ServiceOrder;
  orgId: string;
  onToast: (msg: string) => void;
  onStatusChange?: (patch: Partial<ServiceOrder>) => void;
}

export function OrderPartsPanel({ order, orgId, onToast, onStatusChange }: Props) {
  const profile = useActiveProfile();
  const inv = profileInventory(profile);
  const fin = profileFinance(profile);
  const [rows, setRows] = useState<OrderPartRequest[]>([]);
  const [catalogAll, setCatalogAll] = useState<InventoryPart[]>([]);
  const [sections, setSections] = useState<InventorySection[]>([]);
  const [label, setLabel] = useState('');
  const [partId, setPartId] = useState('');
  const [supplier, setSupplier] = useState('');
  const [busy, setBusy] = useState(false);

  const catalog = useMemo(
    () => filterPartsForProfile(catalogAll, sections, profile.id),
    [catalogAll, sections, profile.id],
  );

  const catalogGroups = useMemo(
    () => catalogOptionGroups(catalogAll, sections, profile.id),
    [catalogAll, sections, profile.id],
  );

  const stats = useMemo(() => {
    const byStatus = Object.fromEntries(FLOW.map((s) => [s, 0])) as Record<OrderPartStatus, number>;
    let costSum = 0;
    for (const r of rows) {
      byStatus[r.status]++;
      if (r.unit_cost) costSum += r.unit_cost;
    }
    const pending = rows.filter((r) => r.status !== 'instalado').length;
    const installed = byStatus.instalado;
    const activeStep =
      FLOW.find((s) => byStatus[s] > 0 && s !== 'instalado') ??
      (installed > 0 ? 'instalado' : 'por_comprar');
    return { byStatus, pending, installed, total: rows.length, costSum, activeStep };
  }, [rows]);

  const reload = useCallback(async () => {
    if (!order.dbOrderId) return;
    const [reqs, parts, sec] = await Promise.all([
      listOrderPartRequests(orgId, order.dbOrderId),
      listInventoryParts(orgId),
      listInventorySections(orgId),
    ]);
    setRows(reqs);
    setCatalogAll(parts);
    setSections(sec);
  }, [orgId, order.dbOrderId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  if (!order.dbOrderId) {
    return (
      <div className="rt-card p-5 text-sm text-ink-500">
        Guarda la orden para gestionar {inv.partPlural.toLowerCase()} pendientes.
      </div>
    );
  }

  async function handleAdd() {
    const text = label.trim() || catalog.find((p) => p.id === partId)?.name;
    if (!text) {
      onToast(`Indica el nombre del ${inv.partSingular.toLowerCase()}`);
      return;
    }
    setBusy(true);
    try {
      const cat = catalog.find((p) => p.id === partId);
      await addOrderPartRequest({
        organizationId: orgId,
        orderId: order.dbOrderId!,
        orderNumber: order.orderNumber,
        label: text,
        inventoryPartId: partId || null,
        unitCost: cat?.unit_cost ?? null,
        supplier: supplier.trim() || null,
      });
      setLabel('');
      setPartId('');
      const current = await listOrderPartRequests(orgId, order.dbOrderId!);
      const hasOpen = current.some((r) => r.status !== 'instalado');
      if (!hasOpen && order.status !== 'esperando_repuesto') {
        await setOrderStatus(order.dbOrderId!, 'esperando_repuesto', {
          organizationId: orgId,
          label: inv.partPlural,
        });
        onStatusChange?.({ status: 'esperando_repuesto' });
      }
      await reload();
      onToast(`${inv.partSingular} agregado a la orden`);
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  async function advance(req: OrderPartRequest) {
    const idx = FLOW.indexOf(req.status);
    const next = FLOW[Math.min(idx + 1, FLOW.length - 1)];
    if (next === req.status) return;
    setBusy(true);
    try {
      await setOrderPartStatus(req.id, next, {
        supplier: supplier || req.supplier || undefined,
        deductStock: inv.enableStock && next === 'instalado',
      });
      await reload();
      onToast(ORDER_PART_STATUS_LABELS[next]);
      const allDone = (await listOrderPartRequests(orgId, order.dbOrderId!)).every(
        (r) => r.status === 'instalado',
      );
      if (allDone && order.status === 'esperando_repuesto') {
        await setOrderStatus(order.dbOrderId!, 'en_reparacion', {
          organizationId: orgId,
          label: 'En reparación',
        });
        onStatusChange?.({ status: 'reparacion' });
        onToast('Todos los repuestos listos — orden en reparación');
      }
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="order-parts">
      <div className="rt-card p-5">
        <div className="order-parts__hero">
          <div className="order-parts__hero-top">
            <div>
              <p className="rt-eyebrow">{fin.partsLabel}</p>
              <h3 className="rt-section-title">{inv.pendingTitle}</h3>
              <p className="order-parts__hint mt-1">
                Orden <strong>#{order.orderNumber}</strong> · Catálogo{' '}
                <strong>{profile.name}</strong>
                {inv.enableStock ? ' · Stock al instalar' : ''}.
              </p>
            </div>
          </div>

          <div className="order-parts__pipeline" role="list" aria-label="Estados del flujo">
            {FLOW.map((step, i) => (
              <div
                key={step}
                role="listitem"
                className={`order-parts__pipe-step${stats.activeStep === step ? ' order-parts__pipe-step--active' : ''}`}
              >
                <span className="order-parts__pipe-num">{i + 1}</span>
                <span className="order-parts__pipe-label">{ORDER_PART_STATUS_LABELS[step]}</span>
                <span className="order-parts__pipe-count">{stats.byStatus[step]}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="order-parts__kpis mt-4">
          <div className="order-parts__kpi">
            <span className="order-parts__kpi-val">{stats.total}</span>
            <span className="order-parts__kpi-lbl">Líneas</span>
          </div>
          <div className={`order-parts__kpi${stats.pending > 0 ? ' order-parts__kpi--warn' : ''}`}>
            <span className="order-parts__kpi-val">{stats.pending}</span>
            <span className="order-parts__kpi-lbl">Pendientes</span>
          </div>
          <div className={`order-parts__kpi${stats.installed > 0 ? ' order-parts__kpi--ok' : ''}`}>
            <span className="order-parts__kpi-val">{stats.installed}</span>
            <span className="order-parts__kpi-lbl">Instalados</span>
          </div>
        </div>

        <div className="order-parts__form-card mt-4">
          <div className="order-parts__form-head">
            <span className="order-parts__form-head-bar" aria-hidden="true" />
            <span className="order-parts__form-head-title">Agregar {inv.partSingular.toLowerCase()}</span>
          </div>
          <div className="order-parts__form-body">
            {catalog.length > 0 ? (
              <label className="order-parts__form-span block">
                <span className="rt-label">Del catálogo</span>
                <select
                  className="rt-input"
                  value={partId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setPartId(id);
                    const hit = catalog.find((p) => p.id === id);
                    if (hit) setLabel(hit.name);
                  }}
                >
                  <option value="">— Escribir manualmente —</option>
                  {catalogGroups.map((g) => (
                    <optgroup key={g.sectionName} label={g.sectionName}>
                      {g.parts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.sku} · {p.name}
                          {inv.enableStock ? ` · stock ${p.qty_on_hand}` : ''}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
            ) : (
              <p className="order-parts__form-span order-parts__catalog-empty">
                No hay piezas de <strong>{profile.name}</strong> en inventario. Escribe la descripción
                manualmente o crea SKUs en la sección Inventario.
              </p>
            )}

            <label className="order-parts__form-span block">
              <span className="rt-label">Descripción</span>
              <input
                className="rt-input"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder={`Ej. ${fin.partsLabel} pantalla OLED`}
              />
            </label>

            <label className="block">
              <span className="rt-label">Proveedor</span>
              <input
                className="rt-input"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="Opcional"
              />
            </label>
          </div>
          <div className="order-parts__form-foot">
            <button
              type="button"
              className="rt-btn-primary order-parts__submit"
              onClick={handleAdd}
              disabled={busy}
            >
              + Agregar a la orden
            </button>
          </div>
        </div>
      </div>

      <div className="order-parts__list-card rt-card !p-0 overflow-hidden">
        <div className="order-parts__list-head-band">
          <span className="order-parts__list-head-title">Líneas de la orden</span>
          <span className="order-parts__list-head-meta">
            {stats.costSum > 0 ? `Costo ref. ${formatMoney(stats.costSum)}` : 'Sin costos'}
          </span>
        </div>

        {rows.length === 0 ? (
          <p className="order-parts__empty">
            Aún no hay {inv.partPlural.toLowerCase()} en esta orden. Usa el formulario de arriba para
            agregar la primera línea.
          </p>
        ) : (
          <div className="order-parts__table-wrap">
            <table className="order-parts__table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>{inv.partSingular}</th>
                  <th>Estado</th>
                  <th>Costo</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const next = FLOW[FLOW.indexOf(r.status) + 1];
                  return (
                    <tr key={r.id}>
                      <td className="order-parts__idx">{i + 1}</td>
                      <td>
                        <div className="order-parts__item-name">{r.label}</div>
                        <div className="order-parts__item-meta">
                          {[r.supplier, r.purchase_order_id ? 'OC vinculada' : '']
                            .filter(Boolean)
                            .join(' · ') || '—'}
                        </div>
                      </td>
                      <td>
                        <span className={`order-parts__status order-parts__status--${r.status}`}>
                          {ORDER_PART_STATUS_LABELS[r.status]}
                        </span>
                      </td>
                      <td className="order-parts__cost">
                        {r.unit_cost ? formatMoney(r.unit_cost) : '—'}
                      </td>
                      <td>
                        {r.status !== 'instalado' && next ? (
                          <button
                            type="button"
                            className="rt-btn-secondary order-parts__advance"
                            onClick={() => advance(r)}
                            disabled={busy}
                          >
                            → {ORDER_PART_STATUS_LABELS[next]}
                          </button>
                        ) : (
                          <span className="order-parts__done">✓ Listo</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {stats.pending > 0 && (
        <div className="order-parts__alert" role="status">
          <span aria-hidden="true">⚠</span>
          <span>
            {stats.pending} {inv.partPlural.toLowerCase()} sin instalar — la orden puede permanecer en
            «Esperando repuesto» hasta completar el flujo.
          </span>
        </div>
      )}
    </div>
  );
}
