import { isFirestoreActive } from '../lib/firebase';
import { fbCreate, fbListWhere, fbUpdate, genId, nowIso, sortByDesc } from '../lib/firestore';
import type { PartRma, PartRmaStatus } from '../types/inventory';

const COL = 'part_rmas';
const LOCAL_KEY = 'reparatech-local-db';
const COUNTER_PREFIX = 'reparatech-rma-counter-';

function loadRows(): PartRma[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? ((JSON.parse(raw) as { part_rmas?: PartRma[] }).part_rmas ?? []) : [];
  } catch {
    return [];
  }
}

function saveRows(rows: PartRma[]): void {
  const raw = localStorage.getItem(LOCAL_KEY);
  const base = raw ? JSON.parse(raw) : {};
  localStorage.setItem(LOCAL_KEY, JSON.stringify({ ...base, part_rmas: rows }));
}

function nextRmaNumber(orgId: string): string {
  const key = COUNTER_PREFIX + orgId;
  const n = Number(localStorage.getItem(key) || '0') + 1;
  localStorage.setItem(key, String(n));
  return `RMA-${String(n).padStart(5, '0')}`;
}

export async function listPartRmas(orgId: string): Promise<PartRma[]> {
  if (isFirestoreActive()) {
    return sortByDesc(
      await fbListWhere<PartRma>(COL, [['organization_id', '==', orgId]]),
      'created_at',
    );
  }
  return loadRows()
    .filter((r) => r.organization_id === orgId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export interface CreatePartRmaInput {
  organizationId: string;
  supplier: string;
  partLabel: string;
  reason: string;
  qty?: number;
  orderId?: string | null;
  orderNumber?: string | null;
  orderPartRequestId?: string | null;
  notes?: string | null;
}

export async function createPartRma(input: CreatePartRmaInput): Promise<PartRma> {
  const t = nowIso();
  const row: Omit<PartRma, 'id'> = {
    organization_id: input.organizationId,
    rma_number: nextRmaNumber(input.organizationId),
    supplier: input.supplier.trim() || 'Sin proveedor',
    part_label: input.partLabel.trim(),
    order_id: input.orderId ?? null,
    order_number: input.orderNumber ?? null,
    order_part_request_id: input.orderPartRequestId ?? null,
    qty: input.qty ?? 1,
    reason: input.reason.trim() || 'Defectuoso',
    status: 'borrador',
    notes: input.notes?.trim() || null,
    created_at: t,
    updated_at: t,
  };

  if (isFirestoreActive()) {
    const created = (await fbCreate(COL, row)) as unknown as PartRma;
    return created;
  }

  const rma: PartRma = { id: genId(), ...row };
  const rows = loadRows();
  rows.unshift(rma);
  saveRows(rows);
  return rma;
}

export async function setPartRmaStatus(id: string, status: PartRmaStatus): Promise<void> {
  const patch = { status, updated_at: nowIso() };
  if (isFirestoreActive()) {
    await fbUpdate(COL, id, patch);
    return;
  }
  const rows = loadRows();
  const idx = rows.findIndex((r) => r.id === id);
  if (idx >= 0) {
    rows[idx] = { ...rows[idx], ...patch };
    saveRows(rows);
  }
}
