import { useCallback, useEffect, useMemo, useState } from 'react';
import { useActiveProfile } from '../../profiles';
import { profileFinance } from '../../profiles/finance';
import { orderChargeAmount, formatMoney } from '../../lib/orderMoney';
import { getRepairOrder } from '../../services/orders';
import {
  listOrderPaymentsForOrder,
  recordOrderPayment,
} from '../../services/finance';
import type { RepairOrder } from '../../types/database';
import type { OrderPayment } from '../../types/finance';
import type { PaymentMethod, ServiceOrder } from '../../types/order';

interface Props {
  order: ServiceOrder;
  orgId: string;
  userId: string | null;
  onToast: (msg: string) => void;
  onDepositChange: (deposit: number, method: PaymentMethod) => void;
}

export function OrderPosPanel({ order, orgId, userId, onToast, onDepositChange }: Props) {
  const profile = useActiveProfile();
  const fin = profileFinance(profile);
  const [ro, setRo] = useState<RepairOrder | null>(null);
  const [payments, setPayments] = useState<OrderPayment[]>([]);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('efectivo');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    if (!order.dbOrderId || !orgId) return;
    const [row, pays] = await Promise.all([
      getRepairOrder(order.dbOrderId),
      listOrderPaymentsForOrder(orgId, order.dbOrderId),
    ]);
    setRo(row);
    setPayments(pays);
  }, [order.dbOrderId, orgId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const due = useMemo(() => orderChargeAmount(ro, order), [ro, order]);
  const collected = (ro?.deposit ?? order.deposit) || 0;
  const pending = Math.max(0, due - collected);

  async function handlePay() {
    if (!order.dbOrderId) {
      onToast('Guarda la orden en Datos antes de cobrar');
      return;
    }
    const amt = Number(amount.replace(/\D/g, '')) || 0;
    if (amt <= 0) {
      onToast('Indica un monto válido');
      return;
    }
    if (amt > pending) {
      onToast(`El saldo pendiente es ${formatMoney(pending)}`);
      return;
    }
    setBusy(true);
    try {
      await recordOrderPayment({
        organizationId: orgId,
        orderId: order.dbOrderId,
        orderNumber: order.orderNumber,
        amount: amt,
        method,
        note,
        createdBy: userId,
        previousDeposit: collected,
      });
      const nextDeposit = collected + amt;
      onDepositChange(nextDeposit, method);
      setAmount('');
      setNote('');
      await reload();
      onToast(`${fin.collectLabel} — ${formatMoney(amt)}`);
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error al registrar cobro');
    } finally {
      setBusy(false);
    }
  }

  if (!order.dbOrderId) {
    return (
      <div className="rt-card p-5 text-sm text-ink-500">
        Guarda la orden en la pestaña <strong>Datos</strong> para habilitar {fin.posTitle.toLowerCase()}.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rt-card p-5">
        <p className="rt-eyebrow">{profile.terms.budget}</p>
        <h3 className="rt-section-title">{fin.posTitle}</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-ink-200 bg-ink-50 p-4">
            <p className="text-xs font-bold uppercase text-ink-500">Total</p>
            <p className="mt-1 font-mono text-xl font-black text-ink-900">{formatMoney(due)}</p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
            <p className="text-xs font-bold uppercase text-emerald-700">Cobrado</p>
            <p className="mt-1 font-mono text-xl font-black text-emerald-800">{formatMoney(collected)}</p>
            {payments.length > 0 && (
              <p className="mt-1 text-[11px] text-emerald-600">{payments.length} cobro(s) registrado(s)</p>
            )}
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
            <p className="text-xs font-bold uppercase text-amber-700">Pendiente</p>
            <p className="mt-1 font-mono text-xl font-black text-amber-800">{formatMoney(pending)}</p>
          </div>
        </div>
      </div>

      {pending > 0 && (
        <div className="rt-card p-5">
          <h4 className="text-sm font-bold text-ink-800">{fin.collectLabel}</h4>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="rt-label">Monto</span>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400">$</span>
                <input
                  className="rt-input pl-7"
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
                  placeholder={String(pending)}
                />
              </div>
              <button
                type="button"
                className="mt-1 text-xs font-semibold text-brand-600"
                onClick={() => setAmount(String(pending))}
              >
                Cobrar saldo completo
              </button>
            </label>
            <label className="block">
              <span className="rt-label">Método</span>
              <select
                className="rt-input"
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              >
                {fin.paymentMethods.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="mt-3 block">
            <span className="rt-label">Nota (opcional)</span>
            <input className="rt-input" value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <button type="button" className="rt-btn-primary mt-4 w-full sm:w-auto" onClick={handlePay} disabled={busy}>
            {fin.collectLabel}
          </button>
        </div>
      )}

      {payments.length > 0 && (
        <div className="rt-card p-5">
          <h4 className="text-sm font-bold text-ink-800">Historial de cobros</h4>
          <ul className="mt-3 divide-y divide-ink-100">
            {payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-2 text-sm">
                <span className="text-ink-600">
                  {new Date(p.created_at).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' })} ·{' '}
                  {fin.paymentMethods.find((m) => m.id === p.method)?.label ?? p.method}
                </span>
                <span className="font-mono font-bold text-ink-900">{formatMoney(p.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
