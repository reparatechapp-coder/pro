import { scheduleB2bPortalSync } from './b2bPortalSync';
import { isFirestoreActive } from '../lib/firebase';
import { fbCreate, fbGet, fbListWhere, fbUpdate, genId, nowIso, sortByDesc } from '../lib/firestore';
import { patchLocalOrder } from './orders';
import { logOrderEvent } from './audit';
import type { CashMovement, CashSession, OrderPayment } from '../types/finance';
import type { PaymentMethod } from '../types/order';

const PAYMENTS = 'order_payments';
const SESSIONS = 'cash_sessions';
const MOVEMENTS = 'cash_movements';
const LOCAL_KEY = 'reparatech-local-db';

interface FinanceLocalDb {
  order_payments?: OrderPayment[];
  cash_sessions?: CashSession[];
  cash_movements?: CashMovement[];
}

function loadFinance(): Required<FinanceLocalDb> {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    const db = raw ? (JSON.parse(raw) as FinanceLocalDb & Record<string, unknown>) : {};
    return {
      order_payments: db.order_payments ?? [],
      cash_sessions: db.cash_sessions ?? [],
      cash_movements: db.cash_movements ?? [],
    };
  } catch {
    return { order_payments: [], cash_sessions: [], cash_movements: [] };
  }
}

function saveFinance(patch: Partial<FinanceLocalDb>): void {
  const raw = localStorage.getItem(LOCAL_KEY);
  const db = raw ? JSON.parse(raw) : {};
  localStorage.setItem(LOCAL_KEY, JSON.stringify({ ...db, ...patch }));
}

export async function listOrderPayments(orgId: string, orderId?: string): Promise<OrderPayment[]> {
  if (isFirestoreActive()) {
    const conds: [string, '==', unknown][] = [['organization_id', '==', orgId]];
    if (orderId) conds.push(['order_id', '==', orderId]);
    return sortByDesc(await fbListWhere<OrderPayment>(PAYMENTS, conds), 'created_at');
  }
  const { order_payments } = loadFinance();
  return order_payments
    .filter((p) => p.organization_id === orgId && (!orderId || p.order_id === orderId))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function listOrderPaymentsForOrder(orgId: string, orderId: string): Promise<OrderPayment[]> {
  return listOrderPayments(orgId, orderId);
}

export async function totalPaidOnOrder(orgId: string, orderId: string): Promise<number> {
  const rows = await listOrderPayments(orgId, orderId);
  return rows.reduce((s, p) => s + (p.amount || 0), 0);
}

export interface RecordPaymentInput {
  organizationId: string;
  orderId: string;
  orderNumber: string;
  amount: number;
  method: PaymentMethod;
  note?: string;
  createdBy?: string | null;
  /** Suma al campo deposit de la orden (seña + cobros). */
  previousDeposit: number;
}

export async function recordOrderPayment(input: RecordPaymentInput): Promise<OrderPayment> {
  if (input.amount <= 0) throw new Error('El monto debe ser mayor a cero');

  const payment: OrderPayment = {
    id: genId(),
    organization_id: input.organizationId,
    order_id: input.orderId,
    order_number: input.orderNumber,
    amount: input.amount,
    method: input.method,
    note: input.note?.trim() || null,
    created_by: input.createdBy ?? null,
    created_at: nowIso(),
  };

  const newDeposit = input.previousDeposit + input.amount;

  if (isFirestoreActive()) {
    await fbCreate(PAYMENTS, payment as unknown as Record<string, unknown>, payment.id);
    await fbUpdate('repair_orders', input.orderId, {
      deposit: newDeposit,
      payment_method: input.method,
    });
    const ro = await fbGet<{ customer_id?: string }>('repair_orders', input.orderId);
    if (ro?.customer_id) scheduleB2bPortalSync(input.organizationId, ro.customer_id);
  } else {
    const fin = loadFinance();
    fin.order_payments.unshift(payment);
    saveFinance({ order_payments: fin.order_payments });
    patchLocalOrder(input.orderId, { deposit: newDeposit, payment_method: input.method });
  }

  const session = await getOpenCashSession(input.organizationId);
  if (session && input.method === 'efectivo') {
    await addCashMovement({
      organizationId: input.organizationId,
      sessionId: session.id,
      kind: 'ingreso',
      amount: input.amount,
      reason: `Cobro orden #${input.orderNumber}`,
      orderId: input.orderId,
      paymentId: payment.id,
    });
  }

  await logOrderEvent({
    organizationId: input.organizationId,
    orderId: input.orderId,
    userId: input.createdBy ?? null,
    eventType: 'PAYMENT_RECORDED',
    description: `Cobro $${input.amount} (${input.method})`,
    metadata: { amount: input.amount, method: input.method },
  }).catch(() => undefined);

  return payment;
}

export async function listCashSessions(orgId: string): Promise<CashSession[]> {
  if (isFirestoreActive()) {
    const rows = await fbListWhere<CashSession>(SESSIONS, [['organization_id', '==', orgId]]);
    return sortByDesc(rows, 'opened_at');
  }
  const { cash_sessions } = loadFinance();
  return cash_sessions
    .filter((s) => s.organization_id === orgId)
    .sort((a, b) => b.opened_at.localeCompare(a.opened_at));
}

export async function getOpenCashSession(orgId: string): Promise<CashSession | null> {
  const rows = await listCashSessions(orgId);
  return rows.find((s) => !s.closed_at) ?? null;
}

export async function openCashSession(
  orgId: string,
  openingFloat: number,
  openedBy: string | null,
): Promise<CashSession> {
  const open = await getOpenCashSession(orgId);
  if (open) throw new Error('Ya hay una caja abierta. Ciérrala antes de abrir otra.');

  const session: CashSession = {
    id: genId(),
    organization_id: orgId,
    opened_at: nowIso(),
    closed_at: null,
    opening_float: openingFloat,
    closing_counted: null,
    expected_cash: null,
    difference: null,
    notes: null,
    opened_by: openedBy,
  };

  if (isFirestoreActive()) {
    await fbCreate(SESSIONS, session as unknown as Record<string, unknown>, session.id);
  } else {
    const fin = loadFinance();
    fin.cash_sessions.unshift(session);
    saveFinance({ cash_sessions: fin.cash_sessions });
  }
  return session;
}

export async function closeCashSession(
  sessionId: string,
  closingCounted: number,
  notes: string | null,
  expectedCash: number,
): Promise<CashSession> {
  const diff = closingCounted - expectedCash;
  const patch = {
    closed_at: nowIso(),
    closing_counted: closingCounted,
    expected_cash: expectedCash,
    difference: diff,
    notes: notes?.trim() || null,
  };

  if (isFirestoreActive()) {
    await fbUpdate(SESSIONS, sessionId, patch);
    const s = await fbGet<CashSession>(SESSIONS, sessionId);
    if (!s) throw new Error('Sesión no encontrada');
    return s;
  }

  const fin = loadFinance();
  const idx = fin.cash_sessions.findIndex((s) => s.id === sessionId);
  if (idx < 0) throw new Error('Sesión no encontrada');
  fin.cash_sessions[idx] = { ...fin.cash_sessions[idx], ...patch };
  saveFinance({ cash_sessions: fin.cash_sessions });
  return fin.cash_sessions[idx];
}

export async function listCashMovements(
  organizationId: string,
  sessionId: string,
): Promise<CashMovement[]> {
  if (isFirestoreActive()) {
    const rows = await fbListWhere<CashMovement>(MOVEMENTS, [
      ['organization_id', '==', organizationId],
      ['session_id', '==', sessionId],
    ]);
    return sortByDesc(rows, 'created_at');
  }
  const { cash_movements } = loadFinance();
  return cash_movements
    .filter((m) => m.session_id === sessionId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function addCashMovement(input: {
  organizationId: string;
  sessionId: string;
  kind: CashMovement['kind'];
  amount: number;
  reason: string;
  orderId?: string | null;
  paymentId?: string | null;
}): Promise<CashMovement> {
  const mov: CashMovement = {
    id: genId(),
    organization_id: input.organizationId,
    session_id: input.sessionId,
    kind: input.kind,
    amount: input.amount,
    reason: input.reason,
    order_id: input.orderId ?? null,
    payment_id: input.paymentId ?? null,
    created_at: nowIso(),
  };

  if (isFirestoreActive()) {
    await fbCreate(MOVEMENTS, mov as unknown as Record<string, unknown>, mov.id);
  } else {
    const fin = loadFinance();
    fin.cash_movements.unshift(mov);
    saveFinance({ cash_movements: fin.cash_movements });
  }
  return mov;
}

/** Efectivo esperado en caja abierta: base + cobros efectivo + movimientos. */
export async function computeExpectedCash(
  orgId: string,
  session: CashSession,
): Promise<number> {
  const payments = await listOrderPayments(orgId);
  const since = session.opened_at;
  const cashPayments = payments
    .filter((p) => p.method === 'efectivo' && p.created_at >= since)
    .reduce((s, p) => s + p.amount, 0);

  const movements = await listCashMovements(orgId, session.id);
  const movNet = movements.reduce(
    (s, m) => s + (m.kind === 'ingreso' ? m.amount : -m.amount),
    0,
  );

  return session.opening_float + cashPayments + movNet;
}
