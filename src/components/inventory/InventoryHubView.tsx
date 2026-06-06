import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useActiveProfile } from '../../profiles';
import { profileInventory } from '../../profiles/inventory';
import {
  listInventoryParts,
  listLowStock,
  seedInventoryDemo,
} from '../../services/inventoryParts';
import { listPendingPartRequests, setOrderPartStatus } from '../../services/orderPartRequests';
import { filterPartsForProfile } from '../../lib/inventoryProfile';
import { seedInventorySections, listInventorySections } from '../../services/inventorySections';
import type { InventoryPart, InventorySection } from '../../types/inventory';
import { ORDER_PART_STATUS_LABELS, type OrderPartRequest, type OrderPartStatus } from '../../types/inventory';
import { SectionBanner } from '../layout/SectionBanner';
import { SectionShell } from '../layout/SectionShell';
import { InventoryCatalogPanel } from './InventoryCatalogPanel';
import { PurchaseOrdersPanel } from './PurchaseOrdersPanel';
import { PartRmaPanel } from './PartRmaPanel';

type HubTab = 'stock' | 'pendientes' | 'compras' | 'rma';

interface Props {
  onToast: (msg: string) => void;
}

const PIPE_BADGE: Record<OrderPartStatus, string> = {
  por_comprar: 'inv-badge inv-badge--amber',
  pedido: 'inv-badge inv-badge--sky',
  recibido: 'inv-badge inv-badge--violet',
  instalado: 'inv-badge inv-badge--emerald',
};

const PIPE_STATUSES: OrderPartStatus[] = ['por_comprar', 'pedido', 'recibido'];

export function InventoryHubView({ onToast }: Props) {
  const { organization } = useAuth();
  const profile = useActiveProfile();
  const inv = profileInventory(profile);
  const orgId = organization?.id ?? '';

  const [tab, setTab] = useState<HubTab>('stock');
  const [parts, setParts] = useState<InventoryPart[]>([]);
  const [sections, setSections] = useState<InventorySection[]>([]);
  const [pending, setPending] = useState<OrderPartRequest[]>([]);
  const [low, setLow] = useState<InventoryPart[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    try {
      const seededSections = await seedInventorySections(orgId, profile.id);
      const byName = Object.fromEntries(seededSections.map((s) => [s.name, s.id]));
      await seedInventoryDemo(orgId, profile.id, { byName });
      const [p, sec, pend, lowRows] = await Promise.all([
        listInventoryParts(orgId),
        listInventorySections(orgId),
        listPendingPartRequests(orgId),
        inv.enableStock ? listLowStock(orgId) : Promise.resolve([]),
      ]);
      const normalized = p.map((row) => ({
        ...row,
        section_id: row.section_id ?? null,
      }));
      setParts(filterPartsForProfile(normalized, sec, profile.id));
      setSections(sec);
      setPending(pend);
      setLow(lowRows);
    } finally {
      setLoading(false);
    }
  }, [orgId, profile.id, inv.enableStock]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const byStatus = useMemo(() => {
    const map: Record<OrderPartStatus, OrderPartRequest[]> = {
      por_comprar: [],
      pedido: [],
      recibido: [],
      instalado: [],
    };
    for (const r of pending) {
      if (r.status !== 'instalado') map[r.status].push(r);
    }
    return map;
  }, [pending]);

  const pendingOpen = useMemo(
    () => pending.filter((r) => r.status !== 'instalado').length,
    [pending],
  );

  async function bumpStatus(req: OrderPartRequest) {
    const order: OrderPartStatus[] = ['por_comprar', 'pedido', 'recibido', 'instalado'];
    const idx = order.indexOf(req.status);
    const next = order[Math.min(idx + 1, order.length - 1)];
    if (next === req.status) return;
    await setOrderPartStatus(req.id, next, { deductStock: inv.enableStock && next === 'instalado' });
    await reload();
    onToast(ORDER_PART_STATUS_LABELS[next]);
  }

  return (
    <SectionShell
      banner={
        <SectionBanner
          variant="inventario"
          compact
          showDescOnMd
          eyebrow="Inventario de repuestos"
          profile={{ name: profile.name, icon: profile.icon }}
          title={inv.moduleTitle}
          description={`Catálogo con buscador y ${inv.sectionPlural.toLowerCase()} personalizables; pendientes por orden.`}
        />
      }
      alerts={
        inv.enableStock && low.length > 0 ? (
          <div className="inv-alert" role="status">
            <strong>⚠ Stock bajo: {low.length} {inv.partPlural.toLowerCase()}</strong>
            <ul>
              {low.slice(0, 8).map((p) => (
                <li key={p.id}>
                  {p.sku} {p.name}: {p.qty_on_hand} / mín {p.min_qty}
                </li>
              ))}
            </ul>
          </div>
        ) : undefined
      }
      nav={{
        variant: 'pills',
        ariaLabel: 'Inventario',
        activeId: tab,
        onSelect: (id) => setTab(id as HubTab),
        items: [
          { id: 'stock', label: 'Catálogo' },
          { id: 'pendientes', label: 'Pendientes', badge: pendingOpen },
          { id: 'compras', label: 'Compras' },
          { id: 'rma', label: 'RMA' },
        ],
      }}
    >
      {loading ? (
        <div className="rt-card inv-panel">
          <p className="inv-empty">Cargando inventario…</p>
        </div>
      ) : tab === 'stock' ? (
        <InventoryCatalogPanel
          orgId={orgId}
          inv={inv}
          parts={parts}
          sections={sections}
          onReload={reload}
          onToast={onToast}
        />
      ) : tab === 'compras' ? (
        <PurchaseOrdersPanel
          orgId={orgId}
          enableStock={inv.enableStock}
          onToast={onToast}
          onReload={reload}
        />
      ) : tab === 'rma' ? (
        <PartRmaPanel orgId={orgId} onToast={onToast} />
      ) : (
        <section className="rt-card inv-panel">
          <header className="inv-head">
            <div className="inv-head-main">
              <span className="inv-bar inv-bar--amber" aria-hidden="true" />
              <div>
                <h2 className="inv-title">Repuestos pendientes por orden</h2>
                <p className="inv-hint">Flujo: por comprar → pedido → recibido → instalado</p>
              </div>
            </div>
            <span className="inv-meta">{pendingOpen} líneas abiertas</span>
          </header>
          <div className="inv-pipeline">
            {PIPE_STATUSES.map((st) => (
              <div key={st} className="inv-pipe-col">
                <div className="inv-pipe-head">
                  <span className={PIPE_BADGE[st]}>{ORDER_PART_STATUS_LABELS[st]}</span>
                  <span className="inv-pipe-count">{byStatus[st].length}</span>
                </div>
                <div className="inv-pipe-items">
                  {byStatus[st].length === 0 ? (
                    <p className="inv-empty">Ninguno</p>
                  ) : (
                    byStatus[st].map((r) => (
                      <div key={r.id} className="inv-pipe-item">
                        <p className="inv-pipe-item__ord">#{r.order_number}</p>
                        <p className="inv-pipe-item__lbl">{r.label}</p>
                        {r.supplier && (
                          <p className="inv-pipe-item__meta">Proveedor: {r.supplier}</p>
                        )}
                        {r.purchase_order_id && (
                          <p className="inv-pipe-item__meta">En orden de compra</p>
                        )}
                        <button
                          type="button"
                          className="inv-pipe-advance"
                          onClick={() => void bumpStatus(r)}
                        >
                          Avanzar →
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </SectionShell>
  );
}
