import { useCallback, useEffect, useState } from 'react';
import { formatMoney } from '../../lib/orderMoney';
import { isActive } from '../../lib/workboard';
import { addOrderPartRequest, listPendingPartRequests } from '../../services/orderPartRequests';
import { listOrgRepairOrders } from '../../services/orders';
import {
  generatePurchaseOrdersFromPending,
  listPurchaseOrderLines,
  listPurchaseOrders,
  setPurchaseOrderStatus,
} from '../../services/purchaseOrders';
import type { RepairOrder } from '../../types/database';
import {
  PURCHASE_ORDER_STATUS_LABELS,
  type PurchaseOrder,
  type PurchaseOrderLine,
  type PurchaseOrderStatus,
} from '../../types/inventory';

interface Props {
  orgId: string;
  enableStock: boolean;
  onToast: (msg: string) => void;
  onReload?: () => void;
}

const PO_BADGE: Record<PurchaseOrderStatus, string> = {
  borrador: 'inv-badge inv-badge--ink',
  enviada: 'inv-badge inv-badge--sky',
  recibida: 'inv-badge inv-badge--emerald',
  cancelada: 'inv-badge inv-badge--rose',
};

function fmt(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' });
}

export function PurchaseOrdersPanel({ orgId, enableStock, onToast, onReload }: Props) {
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [linesMap, setLinesMap] = useState<Record<string, PurchaseOrderLine[]>>({});
  const [openId, setOpenId] = useState<string | null>(null);
  const [pendingBuy, setPendingBuy] = useState(0);
  const [repairOrders, setRepairOrders] = useState<RepairOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [quickOrderId, setQuickOrderId] = useState('');
  const [quickLabel, setQuickLabel] = useState('');
  const [quickSupplier, setQuickSupplier] = useState('');

  const load = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    try {
      const [pos, pend, repairs] = await Promise.all([
        listPurchaseOrders(orgId),
        listPendingPartRequests(orgId),
        listOrgRepairOrders(orgId),
      ]);
      setOrders(pos);
      setPendingBuy(
        pend.filter((r) => r.status === 'por_comprar' && !r.purchase_order_id).length,
      );
      const active = repairs.filter(isActive).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
      setRepairOrders(active);
      if (!quickOrderId && active[0]) setQuickOrderId(active[0].id);

      const map: Record<string, PurchaseOrderLine[]> = {};
      for (const po of pos.slice(0, 30)) {
        map[po.id] = await listPurchaseOrderLines(orgId, po.id);
      }
      setLinesMap(map);
    } finally {
      setLoading(false);
    }
  }, [orgId, quickOrderId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleQuickAdd() {
    const ro = repairOrders.find((r) => r.id === quickOrderId);
    if (!ro) {
      onToast('Selecciona una orden de servicio');
      return;
    }
    if (!quickLabel.trim()) {
      onToast('Escribe qué repuesto hay que comprar');
      return;
    }
    setBusy(true);
    try {
      await addOrderPartRequest({
        organizationId: orgId,
        orderId: ro.id,
        orderNumber: ro.order_number,
        label: quickLabel.trim(),
        supplier: quickSupplier.trim() || null,
      });
      setQuickLabel('');
      onToast('Repuesto agregado — ya puedes generar la OC');
      await load();
      onReload?.();
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerate() {
    if (pendingBuy === 0) {
      onToast('Primero agrega un repuesto «por comprar» (abajo o en la orden, pestaña Repuestos)');
      return;
    }
    setBusy(true);
    try {
      const created = await generatePurchaseOrdersFromPending(orgId);
      onToast(
        created.length === 1
          ? `Orden de compra ${created[0].po_number} creada`
          : `${created.length} órdenes de compra creadas (por proveedor)`,
      );
      await load();
      onReload?.();
      if (created[0]) setOpenId(created[0].id);
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error al generar');
    } finally {
      setBusy(false);
    }
  }

  async function bumpPo(po: PurchaseOrder, next: PurchaseOrderStatus) {
    setBusy(true);
    try {
      await setPurchaseOrderStatus(po.id, next, { deductStockOnReceive: enableStock });
      onToast(PURCHASE_ORDER_STATUS_LABELS[next]);
      await load();
      onReload?.();
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rt-card inv-panel">
      <header className="inv-head">
        <div className="inv-head-main">
          <span className="inv-bar inv-bar--green" aria-hidden="true" />
          <div>
            <h2 className="inv-title">Órdenes de compra a proveedor</h2>
            <p className="inv-hint">
              Agrupa repuestos «por comprar» por proveedor — no se crean solas desde el catálogo
            </p>
          </div>
        </div>
        <button
          type="button"
          className="rt-btn-primary inv-btn"
          onClick={handleGenerate}
          disabled={busy || pendingBuy === 0}
          title={
            pendingBuy === 0
              ? 'Agrega repuestos por comprar antes de generar'
              : 'Crear orden(es) de compra'
          }
        >
          Generar OC ({pendingBuy})
        </button>
      </header>

      {pendingBuy === 0 && !loading && (
        <>
          <div className="inv-callout">
            <strong>¿Por qué sale (0)?</strong>
            <p style={{ margin: '4px 0 0' }}>
              Aún no hay líneas en estado <strong>por comprar</strong> sin OC. Los repuestos se piden
              desde cada orden de servicio.
            </p>
            <ol>
              <li>
                <strong>Nueva orden</strong> → guarda en pestaña <strong>1. Datos</strong>.
              </li>
              <li>
                Pestaña <strong>5. Repuestos</strong> o <strong>Diagnóstico</strong> → enviar a cola.
              </li>
              <li>Agrega descripción + proveedor (opcional).</li>
              <li>Vuelve aquí y pulsa <strong>Generar OC</strong>.</li>
            </ol>
          </div>

          {repairOrders.length > 0 ? (
            <div className="inv-form inv-form--2">
              <p className="inv-form-span" style={{ margin: 0, fontSize: 11, fontWeight: 800, color: '#0f172a' }}>
                Atajo: agregar repuesto desde aquí
              </p>
              <label className="inv-form-span block">
                <span className="rt-label">Orden de servicio</span>
                <select
                  className="rt-input"
                  value={quickOrderId}
                  onChange={(e) => setQuickOrderId(e.target.value)}
                >
                  {repairOrders.map((r) => (
                    <option key={r.id} value={r.id}>
                      #{r.order_number} · {r.device_brand} {r.device_model}
                    </option>
                  ))}
                </select>
              </label>
              <label className="inv-form-span block">
                <span className="rt-label">Repuesto a comprar</span>
                <input
                  className="rt-input"
                  value={quickLabel}
                  onChange={(e) => setQuickLabel(e.target.value)}
                  placeholder="Ej. Flex pantalla iPhone 14"
                />
              </label>
              <label className="block">
                <span className="rt-label">Proveedor (opcional)</span>
                <input
                  className="rt-input"
                  value={quickSupplier}
                  onChange={(e) => setQuickSupplier(e.target.value)}
                  placeholder="Ej. Distribuidor ABC"
                />
              </label>
              <div className="flex items-end">
                <button
                  type="button"
                  className="rt-btn-secondary inv-btn w-full"
                  onClick={handleQuickAdd}
                  disabled={busy}
                >
                  Agregar a la cola
                </button>
              </div>
            </div>
          ) : (
            <p className="inv-empty">
              No hay órdenes activas. Crea una en <strong>Nueva orden</strong> y guárdala en Datos.
            </p>
          )}
        </>
      )}

      {loading ? (
        <p className="inv-empty">Cargando órdenes de compra…</p>
      ) : orders.length === 0 && pendingBuy > 0 ? (
        <p className="inv-empty">
          Tienes <strong>{pendingBuy}</strong> repuesto{pendingBuy === 1 ? '' : 's'} listo
          {pendingBuy === 1 ? '' : 's'}. Pulsa <strong>Generar OC</strong> arriba.
        </p>
      ) : orders.length > 0 ? (
        <div className="inv-list-rows">
          {orders.map((po) => {
            const lines = linesMap[po.id] ?? [];
            const expanded = openId === po.id;
            return (
              <div key={po.id} className="inv-list-row">
                <button
                  type="button"
                  className="inv-list-row__head"
                  onClick={() => setOpenId(expanded ? null : po.id)}
                >
                  <div>
                    <p className="inv-list-row__title">{po.po_number}</p>
                    <p className="inv-list-row__sub">
                      {po.supplier} · {lines.length} línea{lines.length === 1 ? '' : 's'} ·{' '}
                      {formatMoney(po.total_estimated)}
                    </p>
                  </div>
                  <span className={PO_BADGE[po.status]}>
                    {PURCHASE_ORDER_STATUS_LABELS[po.status]}
                  </span>
                </button>

                {expanded && (
                  <div className="inv-list-row__detail">
                    <p style={{ margin: 0, color: '#94a3b8' }}>
                      Creada {fmt(po.created_at)}
                      {po.sent_at ? ` · Enviada ${fmt(po.sent_at)}` : ''}
                      {po.received_at ? ` · Recibida ${fmt(po.received_at)}` : ''}
                    </p>
                    <div className="inv-list-row__lines">
                      {lines.map((l) => (
                        <div key={l.id} className="inv-list-row__line">
                          <span>
                            <strong>#{l.order_number}</strong> {l.label} ×{l.qty}
                          </span>
                          <span style={{ fontFamily: 'ui-monospace, monospace' }}>
                            {formatMoney(l.unit_cost * l.qty)}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="inv-list-row__acts">
                      {po.status === 'borrador' && (
                        <>
                          <button
                            type="button"
                            className="rt-btn-primary inv-btn inv-btn--sm"
                            disabled={busy}
                            onClick={() => void bumpPo(po, 'enviada')}
                          >
                            Marcar enviada
                          </button>
                          <button
                            type="button"
                            className="inv-link text-rose-600"
                            disabled={busy}
                            onClick={() => void bumpPo(po, 'cancelada')}
                          >
                            Cancelar
                          </button>
                        </>
                      )}
                      {po.status === 'enviada' && (
                        <button
                          type="button"
                          className="rt-btn-primary inv-btn inv-btn--sm"
                          disabled={busy}
                          onClick={() => void bumpPo(po, 'recibida')}
                        >
                          Marcar recibida
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
