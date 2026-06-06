import { isFirestoreActive } from '../lib/firebase';
import { fbCreate, fbGet, fbListWhere, fbUpdate, genId, nowIso, sortByDesc } from '../lib/firestore';
import { adjustStock } from './inventoryParts';
import {
  getOrderPartRequest,
  listOrderPartRequests,
  setOrderPartStatus,
} from './orderPartRequests';
import type {
  OrderPartRequest,
  PurchaseOrder,
  PurchaseOrderLine,
  PurchaseOrderStatus,
} from '../types/inventory';

const PO_COL = 'purchase_orders';
const LINE_COL = 'purchase_order_lines';
const LOCAL_KEY = 'reparatech-local-db';
const COUNTER_PREFIX = 'reparatech-po-counter-';

function loadPos(): PurchaseOrder[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? ((JSON.parse(raw) as { purchase_orders?: PurchaseOrder[] }).purchase_orders ?? []) : [];
  } catch {
    return [];
  }
}

function savePos(rows: PurchaseOrder[]): void {
  const raw = localStorage.getItem(LOCAL_KEY);
  const base = raw ? JSON.parse(raw) : {};
  localStorage.setItem(LOCAL_KEY, JSON.stringify({ ...base, purchase_orders: rows }));
}

function loadLines(): PurchaseOrderLine[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw
      ? ((JSON.parse(raw) as { purchase_order_lines?: PurchaseOrderLine[] }).purchase_order_lines ?? [])
      : [];
  } catch {
    return [];
  }
}

function saveLines(rows: PurchaseOrderLine[]): void {
  const raw = localStorage.getItem(LOCAL_KEY);
  const base = raw ? JSON.parse(raw) : {};
  localStorage.setItem(LOCAL_KEY, JSON.stringify({ ...base, purchase_order_lines: rows }));
}

function nextPoNumber(orgId: string): string {
  const key = COUNTER_PREFIX + orgId;
  const n = Number(localStorage.getItem(key) || '0') + 1;
  localStorage.setItem(key, String(n));
  return `OC-${String(n).padStart(5, '0')}`;
}

async function linkRequestToPo(requestId: string, poId: string | null): Promise<void> {
  const patch = { purchase_order_id: poId, updated_at: nowIso() };
  if (isFirestoreActive()) {
    await fbUpdate('order_part_requests', requestId, patch);
    return;
  }
  const raw = localStorage.getItem(LOCAL_KEY);
  const base = raw ? JSON.parse(raw) : {};
  const reqs: OrderPartRequest[] = base.order_part_requests ?? [];
  const idx = reqs.findIndex((r) => r.id === requestId);
  if (idx >= 0) {
    reqs[idx] = { ...reqs[idx], ...patch };
    localStorage.setItem(LOCAL_KEY, JSON.stringify({ ...base, order_part_requests: reqs }));
  }
}

export async function listPurchaseOrders(orgId: string): Promise<PurchaseOrder[]> {
  if (isFirestoreActive()) {
    return sortByDesc(
      await fbListWhere<PurchaseOrder>(PO_COL, [['organization_id', '==', orgId]]),
      'created_at',
    );
  }
  return loadPos()
    .filter((p) => p.organization_id === orgId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function listPurchaseOrderLines(
  orgId: string,
  poId: string,
): Promise<PurchaseOrderLine[]> {
  if (isFirestoreActive()) {
    return await fbListWhere<PurchaseOrderLine>(LINE_COL, [
      ['organization_id', '==', orgId],
      ['purchase_order_id', '==', poId],
    ]);
  }
  return loadLines().filter((l) => l.purchase_order_id === poId);
}

export async function getPurchaseOrder(id: string): Promise<PurchaseOrder | null> {
  if (isFirestoreActive()) return fbGet<PurchaseOrder>(PO_COL, id);
  return loadPos().find((p) => p.id === id) ?? null;
}

function lineTotal(req: OrderPartRequest): number {
  return (req.unit_cost ?? 0) * Math.max(1, req.qty);
}

/** Agrupa repuestos `por_comprar` sin OC en órdenes de compra por proveedor. */
export async function generatePurchaseOrdersFromPending(
  orgId: string,
  opts?: { supplierFilter?: string },
): Promise<PurchaseOrder[]> {
  const pending = (await listOrderPartRequests(orgId)).filter(
    (r) => r.status === 'por_comprar' && !r.purchase_order_id,
  );
  const filtered = opts?.supplierFilter
    ? pending.filter((r) => (r.supplier?.trim() || 'Sin proveedor') === opts.supplierFilter)
    : pending;

  const groups = new Map<string, OrderPartRequest[]>();
  for (const r of filtered) {
    const key = r.supplier?.trim() || 'Sin proveedor';
    const list = groups.get(key) ?? [];
    list.push(r);
    groups.set(key, list);
  }

  const created: PurchaseOrder[] = [];
  for (const [supplier, reqs] of groups) {
    if (reqs.length === 0) continue;
    const po = await createPurchaseOrder({
      organizationId: orgId,
      supplier,
      requestIds: reqs.map((r) => r.id),
    });
    created.push(po);
  }
  return created;
}

export async function createPurchaseOrder(params: {
  organizationId: string;
  supplier: string;
  requestIds: string[];
  notes?: string;
}): Promise<PurchaseOrder> {
  const supplier = params.supplier.trim() || 'Sin proveedor';
  const requests: OrderPartRequest[] = [];
  for (const id of params.requestIds) {
    const r = await getOrderPartRequest(id);
    if (r && r.organization_id === params.organizationId && r.status === 'por_comprar') {
      requests.push(r);
    }
  }
  if (requests.length === 0) {
    throw new Error('No hay líneas válidas para la orden de compra');
  }

  const total = requests.reduce((s, r) => s + lineTotal(r), 0);
  const poRow = {
    organization_id: params.organizationId,
    po_number: nextPoNumber(params.organizationId),
    supplier,
    status: 'borrador' as PurchaseOrderStatus,
    notes: params.notes?.trim() || null,
    total_estimated: total,
    sent_at: null,
    received_at: null,
  };

  let po: PurchaseOrder;
  if (isFirestoreActive()) {
    po = (await fbCreate(PO_COL, poRow)) as unknown as PurchaseOrder;
  } else {
    const t = nowIso();
    po = { id: genId(), ...poRow, created_at: t, updated_at: t };
    const all = loadPos();
    all.unshift(po);
    savePos(all);
  }

  for (const r of requests) {
    const line = {
      organization_id: params.organizationId,
      purchase_order_id: po.id,
      order_part_request_id: r.id,
      order_id: r.order_id,
      order_number: r.order_number,
      label: r.label,
      qty: r.qty,
      unit_cost: r.unit_cost ?? 0,
    };
    if (isFirestoreActive()) {
      await fbCreate(LINE_COL, line);
    } else {
      const lines = loadLines();
      lines.push({ id: genId(), ...line });
      saveLines(lines);
    }
    await linkRequestToPo(r.id, po.id);
  }

  return po;
}

export async function setPurchaseOrderStatus(
  poId: string,
  status: PurchaseOrderStatus,
  opts?: { deductStockOnReceive?: boolean },
): Promise<void> {
  const po = await getPurchaseOrder(poId);
  if (!po) throw new Error('Orden de compra no encontrada');

  const patch: Partial<PurchaseOrder> = {
    status,
    updated_at: nowIso(),
    ...(status === 'enviada' ? { sent_at: nowIso() } : {}),
    ...(status === 'recibida' ? { received_at: nowIso() } : {}),
  };

  if (isFirestoreActive()) {
    await fbUpdate(PO_COL, poId, patch);
  } else {
    const all = loadPos();
    const idx = all.findIndex((p) => p.id === poId);
    if (idx >= 0) {
      all[idx] = { ...all[idx], ...patch } as PurchaseOrder;
      savePos(all);
    }
  }

  const lines = await listPurchaseOrderLines(po.organization_id, poId);

  if (status === 'enviada') {
    for (const line of lines) {
      if (!line.order_part_request_id) continue;
      const req = await getOrderPartRequest(line.order_part_request_id);
      if (req?.status === 'por_comprar') {
        await setOrderPartStatus(line.order_part_request_id, 'pedido', {
          supplier: po.supplier,
        });
      }
    }
  }

  if (status === 'recibida') {
    for (const line of lines) {
      if (!line.order_part_request_id) continue;
      const req = await getOrderPartRequest(line.order_part_request_id);
      if (!req || req.status === 'instalado') continue;
      if (req.status !== 'recibido') {
        await setOrderPartStatus(line.order_part_request_id, 'recibido', { supplier: po.supplier });
      }
      if (opts?.deductStockOnReceive === false) continue;
      if (req.inventory_part_id) {
        await adjustStock(req.inventory_part_id, Math.max(1, line.qty));
      }
    }
  }

  if (status === 'cancelada') {
    for (const line of lines) {
      if (line.order_part_request_id) {
        await linkRequestToPo(line.order_part_request_id, null);
      }
    }
  }
}
