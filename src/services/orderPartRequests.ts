import { isFirestoreActive } from '../lib/firebase';
import { fbCreate, fbGet, fbListWhere, fbUpdate, genId, nowIso, sortByDesc } from '../lib/firestore';
import { adjustStock } from './inventoryParts';
import type { OrderPartRequest, OrderPartStatus } from '../types/inventory';

const REQUESTS = 'order_part_requests';
const LOCAL_KEY = 'reparatech-local-db';

function loadRequests(): OrderPartRequest[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw
      ? ((JSON.parse(raw) as { order_part_requests?: OrderPartRequest[] }).order_part_requests ?? [])
      : [];
  } catch {
    return [];
  }
}

function saveRequests(rows: OrderPartRequest[]): void {
  const raw = localStorage.getItem(LOCAL_KEY);
  const base = raw ? JSON.parse(raw) : {};
  localStorage.setItem(LOCAL_KEY, JSON.stringify({ ...base, order_part_requests: rows }));
}

export async function listOrderPartRequests(
  orgId: string,
  orderId?: string,
): Promise<OrderPartRequest[]> {
  if (isFirestoreActive()) {
    const conds: [string, '==', unknown][] = [['organization_id', '==', orgId]];
    if (orderId) conds.push(['order_id', '==', orderId]);
    return sortByDesc(await fbListWhere<OrderPartRequest>(REQUESTS, conds), 'updated_at');
  }
  return loadRequests()
    .filter((r) => r.organization_id === orgId && (!orderId || r.order_id === orderId))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

export async function listPendingPartRequests(orgId: string): Promise<OrderPartRequest[]> {
  const all = await listOrderPartRequests(orgId);
  return all.filter((r) => r.status !== 'instalado');
}

export async function addOrderPartRequest(params: {
  organizationId: string;
  orderId: string;
  orderNumber: string;
  label: string;
  qty?: number;
  inventoryPartId?: string | null;
  unitCost?: number | null;
  supplier?: string | null;
}): Promise<OrderPartRequest> {
  const row = {
    organization_id: params.organizationId,
    order_id: params.orderId,
    order_number: params.orderNumber,
    label: params.label.trim(),
    qty: params.qty ?? 1,
    status: 'por_comprar' as OrderPartStatus,
    inventory_part_id: params.inventoryPartId ?? null,
    supplier: params.supplier?.trim() || null,
    unit_cost: params.unitCost ?? null,
    notes: null,
    purchase_order_id: null,
  };

  if (isFirestoreActive()) {
    return (await fbCreate(REQUESTS, row)) as unknown as OrderPartRequest;
  }

  const req: OrderPartRequest = { id: genId(), ...row, created_at: nowIso(), updated_at: nowIso() };
  const all = loadRequests();
  all.unshift(req);
  saveRequests(all);
  return req;
}

export async function getOrderPartRequest(requestId: string): Promise<OrderPartRequest | null> {
  if (isFirestoreActive()) return fbGet<OrderPartRequest>(REQUESTS, requestId);
  return loadRequests().find((r) => r.id === requestId) ?? null;
}

export async function setOrderPartStatus(
  requestId: string,
  status: OrderPartStatus,
  opts?: { supplier?: string; deductStock?: boolean },
): Promise<void> {
  let current = await getOrderPartRequest(requestId);
  const all = loadRequests();

  const patch = {
    status,
    supplier: opts?.supplier?.trim() || current?.supplier || null,
    updated_at: nowIso(),
  };

  if (isFirestoreActive()) {
    await fbUpdate(REQUESTS, requestId, patch);
    current = { ...(current ?? ({} as OrderPartRequest)), ...patch, id: requestId };
  } else {
    const idx = all.findIndex((r) => r.id === requestId);
    if (idx >= 0) {
      all[idx] = { ...all[idx], ...patch };
      saveRequests(all);
      current = all[idx];
    }
  }

  if (
    opts?.deductStock &&
    status === 'instalado' &&
    current?.inventory_part_id
  ) {
    await adjustStock(current.inventory_part_id, -Math.max(1, current.qty));
  }
}
