import { useCallback, useEffect, useState } from 'react';
import { formatMoney } from '../../lib/orderMoney';
import {
  addCashMovement,
  closeCashSession,
  computeExpectedCash,
  getOpenCashSession,
  listCashMovements,
  openCashSession,
} from '../../services/finance';
import type { CashMovement, CashSession } from '../../types/finance';

interface Props {
  orgId: string;
  userId: string | null;
  onToast: (msg: string) => void;
}

export function CashSessionPanel({ orgId, userId, onToast }: Props) {
  const [session, setSession] = useState<CashSession | null>(null);
  const [movements, setMovements] = useState<CashMovement[]>([]);
  const [expected, setExpected] = useState(0);
  const [openFloat, setOpenFloat] = useState('50000');
  const [counted, setCounted] = useState('');
  const [movAmount, setMovAmount] = useState('');
  const [movReason, setMovReason] = useState('');
  const [movKind, setMovKind] = useState<'ingreso' | 'egreso'>('egreso');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    if (!orgId) return;
    const open = await getOpenCashSession(orgId);
    setSession(open);
    if (open) {
      const [movs, exp] = await Promise.all([
        listCashMovements(orgId, open.id),
        computeExpectedCash(orgId, open),
      ]);
      setMovements(movs);
      setExpected(exp);
    } else {
      setMovements([]);
      setExpected(0);
    }
  }, [orgId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function handleOpen() {
    const n = Number(openFloat.replace(/\D/g, '')) || 0;
    setBusy(true);
    try {
      await openCashSession(orgId, n, userId);
      onToast('Caja abierta');
      await reload();
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  async function handleClose() {
    if (!session) return;
    const n = Number(counted.replace(/\D/g, '')) || 0;
    setBusy(true);
    try {
      await closeCashSession(session.id, n, notes, expected);
      onToast('Caja cerrada — arqueo guardado');
      setCounted('');
      setNotes('');
      await reload();
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  async function handleMovement() {
    if (!session) return;
    const n = Number(movAmount.replace(/\D/g, '')) || 0;
    if (!movReason.trim() || n <= 0) {
      onToast('Monto y motivo obligatorios');
      return;
    }
    setBusy(true);
    try {
      await addCashMovement({
        organizationId: orgId,
        sessionId: session.id,
        kind: movKind,
        amount: n,
        reason: movReason.trim(),
      });
      setMovAmount('');
      setMovReason('');
      onToast('Movimiento registrado');
      await reload();
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  if (!session) {
    return (
      <div className="rt-card p-5">
        <h3 className="rt-section-title">Apertura de caja</h3>
        <p className="mt-1 text-sm text-ink-500">
          Registra el efectivo inicial del turno. Los cobros en efectivo se suman al arqueo esperado.
        </p>
        <label className="mt-4 block max-w-xs">
          <span className="rt-label">Base en caja ($)</span>
          <input
            className="rt-input"
            inputMode="numeric"
            value={openFloat}
            onChange={(e) => setOpenFloat(e.target.value.replace(/\D/g, ''))}
          />
        </label>
        <button type="button" className="rt-btn-primary mt-4" onClick={handleOpen} disabled={busy}>
          Abrir caja
        </button>
      </div>
    );
  }

  const diffPreview =
    counted.trim() !== '' ? Number(counted.replace(/\D/g, '')) - expected : null;

  return (
    <div className="space-y-4">
      <div className="rt-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="rt-eyebrow text-emerald-600">Turno abierto</p>
            <h3 className="rt-section-title">Control de caja</h3>
            <p className="text-xs text-ink-500">
              Desde {new Date(session.opened_at).toLocaleString('es-CO')}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-bold uppercase text-ink-500">Efectivo esperado</p>
            <p className="font-mono text-2xl font-black text-ink-900">{formatMoney(expected)}</p>
          </div>
        </div>
        <p className="mt-2 text-sm text-ink-500">
          Base: {formatMoney(session.opening_float)} + cobros y movimientos del turno.
        </p>
      </div>

      <div className="rt-card p-5">
        <h4 className="text-sm font-bold">Movimiento manual</h4>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${movKind === 'ingreso' ? 'bg-emerald-600 text-white' : 'bg-ink-100'}`}
            onClick={() => setMovKind('ingreso')}
          >
            Ingreso
          </button>
          <button
            type="button"
            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${movKind === 'egreso' ? 'bg-rose-600 text-white' : 'bg-ink-100'}`}
            onClick={() => setMovKind('egreso')}
          >
            Egreso
          </button>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <input
            className="rt-input"
            placeholder="Monto"
            inputMode="numeric"
            value={movAmount}
            onChange={(e) => setMovAmount(e.target.value.replace(/\D/g, ''))}
          />
          <input
            className="rt-input"
            placeholder="Motivo (ej. compra insumo)"
            value={movReason}
            onChange={(e) => setMovReason(e.target.value)}
          />
        </div>
        <button type="button" className="rt-btn-secondary mt-3 text-sm" onClick={handleMovement} disabled={busy}>
          Registrar movimiento
        </button>
      </div>

      {movements.length > 0 && (
        <div className="rt-card p-5">
          <h4 className="text-sm font-bold">Movimientos del turno</h4>
          <ul className="mt-2 divide-y divide-ink-100 text-sm">
            {movements.map((m) => (
              <li key={m.id} className="flex justify-between py-2">
                <span className={m.kind === 'ingreso' ? 'text-emerald-700' : 'text-rose-700'}>
                  {m.kind === 'ingreso' ? '+' : '−'} {m.reason}
                </span>
                <span className="font-mono font-bold">{formatMoney(m.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rt-card p-5">
        <h4 className="text-sm font-bold">Cierre y arqueo</h4>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="rt-label">Efectivo contado ($)</span>
            <input
              className="rt-input"
              inputMode="numeric"
              value={counted}
              onChange={(e) => setCounted(e.target.value.replace(/\D/g, ''))}
            />
          </label>
          <label className="block">
            <span className="rt-label">Notas</span>
            <input className="rt-input" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>
        </div>
        {diffPreview != null && (
          <p
            className={`mt-2 text-sm font-bold ${diffPreview === 0 ? 'text-emerald-600' : diffPreview < 0 ? 'text-rose-600' : 'text-amber-600'}`}
          >
            Diferencia: {formatMoney(diffPreview)}
          </p>
        )}
        <button type="button" className="rt-btn-primary mt-4" onClick={handleClose} disabled={busy}>
          Cerrar caja
        </button>
      </div>
    </div>
  );
}
