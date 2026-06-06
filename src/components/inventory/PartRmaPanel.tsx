import { useCallback, useEffect, useState } from 'react';
import { listOrderPartRequests } from '../../services/orderPartRequests';
import { createPartRma, listPartRmas, setPartRmaStatus } from '../../services/partRma';
import {
  PART_RMA_STATUS_LABELS,
  type OrderPartRequest,
  type PartRma,
  type PartRmaStatus,
} from '../../types/inventory';

interface Props {
  orgId: string;
  onToast: (msg: string) => void;
}

const RMA_BADGE: Record<PartRmaStatus, string> = {
  borrador: 'inv-badge inv-badge--ink',
  enviado: 'inv-badge inv-badge--sky',
  resuelto: 'inv-badge inv-badge--emerald',
  rechazado: 'inv-badge inv-badge--rose',
};

export function PartRmaPanel({ orgId, onToast }: Props) {
  const [rmas, setRmas] = useState<PartRma[]>([]);
  const [candidates, setCandidates] = useState<OrderPartRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [supplier, setSupplier] = useState('');
  const [partLabel, setPartLabel] = useState('');
  const [reason, setReason] = useState('Defectuoso / DOA');
  const [fromReqId, setFromReqId] = useState('');

  const load = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    try {
      const [rows, reqs] = await Promise.all([listPartRmas(orgId), listOrderPartRequests(orgId)]);
      setRmas(rows);
      setCandidates(
        reqs.filter((r) => r.status === 'recibido' || r.status === 'instalado').slice(0, 40),
      );
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    void load();
  }, [load]);

  function pickRequest(id: string) {
    setFromReqId(id);
    const r = candidates.find((c) => c.id === id);
    if (!r) return;
    setPartLabel(r.label);
    setSupplier(r.supplier ?? '');
  }

  async function handleCreate() {
    if (!partLabel.trim()) {
      onToast('Indica qué repuesto devuelves');
      return;
    }
    const req = candidates.find((c) => c.id === fromReqId);
    setBusy(true);
    try {
      const created = await createPartRma({
        organizationId: orgId,
        supplier,
        partLabel,
        reason,
        orderId: req?.order_id ?? null,
        orderNumber: req?.order_number ?? null,
        orderPartRequestId: req?.id ?? null,
      });
      onToast(`RMA ${created.rma_number} creada`);
      setPartLabel('');
      setFromReqId('');
      await load();
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  async function bump(rma: PartRma, next: PartRmaStatus) {
    setBusy(true);
    try {
      await setPartRmaStatus(rma.id, next);
      onToast(PART_RMA_STATUS_LABELS[next]);
      await load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rt-card inv-panel">
      <header className="inv-head">
        <div className="inv-head-main">
          <span className="inv-bar inv-bar--rose" aria-hidden="true" />
          <div>
            <h2 className="inv-title">Devolución RMA a proveedor</h2>
            <p className="inv-hint">Borrador → enviado → crédito o rechazo</p>
          </div>
        </div>
      </header>

      <div className="inv-form inv-form--2">
        <label className="inv-form-span block">
          <span className="rt-label">Desde repuesto recibido (opcional)</span>
          <select className="rt-input" value={fromReqId} onChange={(e) => pickRequest(e.target.value)}>
            <option value="">— Manual —</option>
            {candidates.map((r) => (
              <option key={r.id} value={r.id}>
                #{r.order_number} · {r.label}
                {r.supplier ? ` · ${r.supplier}` : ''}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="rt-label">Repuesto</span>
          <input className="rt-input" value={partLabel} onChange={(e) => setPartLabel(e.target.value)} />
        </label>
        <label className="block">
          <span className="rt-label">Proveedor</span>
          <input className="rt-input" value={supplier} onChange={(e) => setSupplier(e.target.value)} />
        </label>
        <label className="inv-form-span block">
          <span className="rt-label">Motivo</span>
          <input className="rt-input" value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
        <div className="inv-form-span">
          <button
            type="button"
            className="rt-btn-primary inv-btn"
            disabled={busy}
            onClick={handleCreate}
          >
            Crear RMA
          </button>
        </div>
      </div>

      {loading ? (
        <p className="inv-empty">Cargando RMA…</p>
      ) : rmas.length === 0 ? (
        <p className="inv-empty">Sin devoluciones RMA registradas.</p>
      ) : (
        <div className="inv-list-rows">
          {rmas.map((rma) => (
            <div key={rma.id} className="inv-list-row">
              <div className="inv-list-row__head" style={{ cursor: 'default' }}>
                <div>
                  <p className="inv-list-row__title">{rma.rma_number}</p>
                  <p className="inv-list-row__sub">
                    {rma.part_label} · {rma.supplier}
                    {rma.order_number ? ` · Orden #${rma.order_number}` : ''}
                  </p>
                  <p style={{ margin: '2px 0 0', fontSize: 10, color: '#94a3b8' }}>{rma.reason}</p>
                </div>
                <span className={RMA_BADGE[rma.status]}>{PART_RMA_STATUS_LABELS[rma.status]}</span>
              </div>
              {(rma.status === 'borrador' || rma.status === 'enviado') && (
                <div className="inv-list-row__detail">
                  <div className="inv-list-row__acts">
                    {rma.status === 'borrador' && (
                      <button
                        type="button"
                        className="rt-btn-secondary inv-btn inv-btn--sm"
                        disabled={busy}
                        onClick={() => void bump(rma, 'enviado')}
                      >
                        Marcar enviado
                      </button>
                    )}
                    {rma.status === 'enviado' && (
                      <>
                        <button
                          type="button"
                          className="rt-btn-primary inv-btn inv-btn--sm"
                          disabled={busy}
                          onClick={() => void bump(rma, 'resuelto')}
                        >
                          Crédito / reemplazo
                        </button>
                        <button
                          type="button"
                          className="inv-link text-rose-600"
                          disabled={busy}
                          onClick={() => void bump(rma, 'rechazado')}
                        >
                          Rechazado
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
