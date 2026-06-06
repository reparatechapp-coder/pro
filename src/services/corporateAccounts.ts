import { isFirestoreActive } from '../lib/firebase';
import {
  fbCreate,
  fbDelete,
  fbGet,
  fbListWhere,
  fbSet,
  fbUpdate,
  genId,
  nowIso,
} from '../lib/firestore';
import { listCustomers } from './customers';
import { listOrgRepairOrders } from './orders';
import { orderChargeAmount } from '../lib/orderMoney';
import type { Customer, RepairOrder } from '../types/database';
import type { CorporateAccount, CorporateAccountInput } from '../types/corporate';

const COL = 'corporate_accounts';
const B2B_PORTALS = 'b2b_portals';

function storageKey(orgId: string): string {
  return `reparatech-corporate-${orgId}`;
}

function loadLocal(orgId: string): CorporateAccount[] {
  try {
    const raw = localStorage.getItem(storageKey(orgId));
    if (raw) return JSON.parse(raw) as CorporateAccount[];
  } catch {
    /* ignore */
  }
  return [];
}

function saveLocal(orgId: string, rows: CorporateAccount[]): void {
  localStorage.setItem(storageKey(orgId), JSON.stringify(rows));
}

function makePortalToken(): string {
  return `b2b-${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
}

export function b2bPortalUrl(token: string): string {
  const base = `${window.location.origin}${window.location.pathname}`.replace(/\/+$/, '');
  return `${base}/#/b2b/${encodeURIComponent(token)}`;
}

export async function listCorporateAccounts(orgId: string): Promise<CorporateAccount[]> {
  if (isFirestoreActive()) {
    const rows = await fbListWhere<CorporateAccount>(COL, [['organization_id', '==', orgId]]);
    return rows.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }
  return loadLocal(orgId).sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export async function getCorporateAccount(id: string): Promise<CorporateAccount | null> {
  if (isFirestoreActive()) {
    return fbGet<CorporateAccount>(COL, id);
  }
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith('reparatech-corporate-')) continue;
    const hit = loadLocal(key.replace('reparatech-corporate-', '')).find((a) => a.id === id);
    if (hit) return hit;
  }
  return null;
}

export async function getCorporateByPortalToken(token: string): Promise<CorporateAccount | null> {
  if (isFirestoreActive()) {
    const snap = await fbGet<B2bPortalFirestoreDoc>(B2B_PORTALS, token);
    if (snap?.account) return snap.account;
    const rows = await fbListWhere<CorporateAccount>(COL, [['portal_token', '==', token]]);
    return rows[0] ?? null;
  }
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith('reparatech-corporate-')) continue;
    const hit = loadLocal(key.replace('reparatech-corporate-', '')).find((a) => a.portal_token === token);
    if (hit) return hit;
  }
  return null;
}

export async function upsertCorporateAccount(
  orgId: string,
  input: CorporateAccountInput,
  id?: string,
): Promise<CorporateAccount> {
  const t = nowIso();
  const payload = {
    organization_id: orgId,
    name: input.name.trim(),
    nit: input.nit.trim(),
    contact_name: input.contact_name.trim(),
    contact_email: input.contact_email.trim(),
    contact_phone: input.contact_phone.trim(),
    payment_terms_days: Math.max(0, input.payment_terms_days ?? 30),
    notes: input.notes?.trim() ?? '',
    updated_at: t,
  };

  if (isFirestoreActive()) {
    let account: CorporateAccount;
    if (id) {
      await fbUpdate(COL, id, payload);
      account = (await fbGet<CorporateAccount>(COL, id)) as CorporateAccount;
    } else {
      account = (await fbCreate(COL, {
        ...payload,
        portal_token: makePortalToken(),
      })) as unknown as CorporateAccount;
    }
    await refreshB2bPortalSnapshot(account);
    return account;
  }

  const list = loadLocal(orgId);
  if (id) {
    const idx = list.findIndex((a) => a.id === id);
    if (idx < 0) throw new Error('Cuenta no encontrada');
    list[idx] = { ...list[idx], ...payload, id };
    saveLocal(orgId, list);
    return list[idx];
  }
  const account: CorporateAccount = {
    id: genId(),
    ...payload,
    portal_token: makePortalToken(),
    created_at: t,
  };
  list.push(account);
  saveLocal(orgId, list);
  return account;
}

export async function deleteCorporateAccount(orgId: string, id: string): Promise<void> {
  if (isFirestoreActive()) {
    const existing = await fbGet<CorporateAccount>(COL, id);
    await fbDelete(COL, id);
    if (existing?.portal_token) {
      await fbDelete(B2B_PORTALS, existing.portal_token);
    }
    return;
  }
  saveLocal(orgId, loadLocal(orgId).filter((a) => a.id !== id));
}

export async function listCustomersForCorporate(account: CorporateAccount): Promise<Customer[]> {
  const all = await listCustomers(account.organization_id);
  return all.filter((c) => c.corporate_account_id === account.id);
}

export interface B2bPortalSummary {
  account: CorporateAccount;
  customers: Customer[];
  orders: RepairOrder[];
  totalOrders: number;
  activeOrders: number;
  pendingApproval: number;
  readyPickup: number;
  totalBilled: number;
  totalCollected: number;
  totalPending: number;
}

/** Snapshot público en Firestore (mismo patrón que `shares/{token}`). */
type B2bPortalFirestoreDoc = B2bPortalSummary & {
  organization_id: string;
  portal_token: string;
  corporate_account_id: string;
  snapshot_updated_at: string;
};

async function buildB2bPortalSummary(account: CorporateAccount): Promise<B2bPortalSummary> {
  const customers = await listCustomersForCorporate(account);
  const customerIds = new Set(customers.map((c) => c.id));
  const allOrders = await listOrgRepairOrders(account.organization_id, { skipBranchFilter: true });
  const orders = allOrders
    .filter((o) => customerIds.has(o.customer_id))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));

  let totalBilled = 0;
  let totalCollected = 0;
  for (const o of orders) {
    const due = orderChargeAmount(o);
    totalBilled += due;
    totalCollected += o.deposit ?? 0;
  }

  return {
    account,
    customers,
    orders,
    totalOrders: orders.length,
    activeOrders: orders.filter((o) => o.status !== 'entregado').length,
    pendingApproval: orders.filter((o) => o.status === 'esperando_aprobacion').length,
    readyPickup: orders.filter((o) => o.status === 'listo').length,
    totalBilled,
    totalCollected,
    totalPending: Math.max(0, totalBilled - totalCollected),
  };
}

/** Publica/actualiza el snapshot del portal B2B (requiere usuario del taller autenticado). */
export async function refreshB2bPortalSnapshot(account: CorporateAccount): Promise<void> {
  if (!isFirestoreActive() || !account.portal_token) return;
  const summary = await buildB2bPortalSummary(account);
  const doc: B2bPortalFirestoreDoc = {
    ...summary,
    organization_id: account.organization_id,
    portal_token: account.portal_token,
    corporate_account_id: account.id,
    snapshot_updated_at: nowIso(),
  };
  await fbSet(B2B_PORTALS, account.portal_token, doc as unknown as Record<string, unknown>);
}

export async function loadB2bPortalData(token: string): Promise<B2bPortalSummary | null> {
  if (isFirestoreActive()) {
    const snap = await fbGet<B2bPortalFirestoreDoc>(B2B_PORTALS, token);
    if (!snap?.account) return null;
    return {
      account: snap.account,
      customers: snap.customers ?? [],
      orders: snap.orders ?? [],
      totalOrders: snap.totalOrders ?? 0,
      activeOrders: snap.activeOrders ?? 0,
      pendingApproval: snap.pendingApproval ?? 0,
      readyPickup: snap.readyPickup ?? 0,
      totalBilled: snap.totalBilled ?? 0,
      totalCollected: snap.totalCollected ?? 0,
      totalPending: snap.totalPending ?? 0,
    };
  }

  const account = await getCorporateByPortalToken(token);
  if (!account) return null;
  return buildB2bPortalSummary(account);
}

export function exportB2bStatementCsv(summary: B2bPortalSummary): void {
  const rows: string[][] = [
    ['order_number', 'status', 'customer_id', 'device', 'failure', 'total', 'collected', 'pending', 'updated_at'],
  ];
  const custMap = Object.fromEntries(summary.customers.map((c) => [c.id, c.name]));
  for (const o of summary.orders) {
    const due = orderChargeAmount(o);
    const collected = o.deposit ?? 0;
    rows.push([
      o.order_number,
      o.status,
      custMap[o.customer_id] ?? o.customer_id,
      `${o.device_brand ?? ''} ${o.device_model ?? ''}`.trim(),
      o.failure_reported,
      String(due),
      String(collected),
      String(Math.max(0, due - collected)),
      o.updated_at,
    ]);
  }
  const esc = (c: string) => `"${c.replace(/"/g, '""')}"`;
  const body = rows.map((r) => r.map((c) => esc(String(c ?? ''))).join(',')).join('\n');
  const blob = new Blob(['\ufeff' + body], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `estado-cuenta-${summary.account.name.replace(/\s+/g, '-')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
