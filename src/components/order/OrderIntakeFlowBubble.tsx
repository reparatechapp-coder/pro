import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { flowIdFromStatus, statusFromFlowId } from '../common/StatusStepper';
import { useActiveProfile } from '../../profiles';
import type { ServiceOrder } from '../../types/order';

interface Props {
  order: ServiceOrder;
  onChange: (patch: Partial<ServiceOrder>) => void;
  /** Progreso del formulario de ingreso (0–100) */
  intakePercent?: number;
}

export function OrderIntakeFlowBubble({ order, onChange, intakePercent = 0 }: Props) {
  const profile = useActiveProfile();
  const steps = profile.statusFlow;
  const flowId = flowIdFromStatus(order.status);
  const idx = Math.max(0, steps.findIndex((s) => s.id === flowId));
  const current = steps[idx] ?? steps[0];
  const progress = steps.length > 1 ? Math.round((idx / (steps.length - 1)) * 100) : 0;

  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function pickStep(nextFlowId: string) {
    if (nextFlowId === flowId) {
      setOpen(false);
      return;
    }
    onChange({ status: statusFromFlowId(nextFlowId) });
    setOpen(false);
  }

  return (
    <div className="ord-flow-bubble" ref={rootRef}>
      <div className="ord-flow-bubble__rail" aria-hidden="true">
        {steps.map((s, i) => {
          const done = i < idx;
          const active = i === idx;
          return (
            <span
              key={s.id}
              className={`ord-flow-bubble__orbit${active ? ' ord-flow-bubble__orbit--on' : ''}${done ? ' ord-flow-bubble__orbit--done' : ''}`}
            />
          );
        })}
      </div>

      <button
        type="button"
        className={`ord-flow-bubble__trigger${open ? ' ord-flow-bubble__trigger--open' : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span className="ord-flow-bubble__ring" style={{ '--ord-flow-pct': `${progress}%` } as CSSProperties}>
          <span className="ord-flow-bubble__core" aria-hidden="true">
            <span className="ord-flow-bubble__step-num">{idx + 1}</span>
          </span>
        </span>
        <span className="ord-flow-bubble__copy">
          <span className="ord-flow-bubble__kicker">Estado de la reparación</span>
          <span className="ord-flow-bubble__label">{current?.label ?? order.status}</span>
          <span className="ord-flow-bubble__meta">
            Paso {idx + 1} de {steps.length}
            {intakePercent > 0 && intakePercent < 100 ? (
              <>
                {' '}
                · Datos {intakePercent}%
              </>
            ) : intakePercent >= 100 ? (
              <> · Datos completos</>
            ) : null}
          </span>
        </span>
        <span className="ord-flow-bubble__chev" aria-hidden="true">
          {open ? '▴' : '▾'}
        </span>
      </button>

      {open ? (
        <div className="ord-flow-bubble__panel" role="listbox" aria-label="Cambiar estado de la orden">
          <p className="ord-flow-bubble__panel-hint">
            Toca una etapa para ubicar la orden en el flujo · El cliente ve el mismo avance en su portal
          </p>
          <div className="ord-flow-bubble__steps">
            {steps.map((s, i) => {
              const done = i < idx;
              const active = i === idx;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  className={`ord-flow-bubble__step${active ? ' ord-flow-bubble__step--on' : ''}${done ? ' ord-flow-bubble__step--done' : ''}`}
                  onClick={() => pickStep(s.id)}
                >
                  <span className="ord-flow-bubble__step-badge">{done ? '✓' : i + 1}</span>
                  <span className="ord-flow-bubble__step-text">
                    <span className="ord-flow-bubble__step-lbl">{s.label}</span>
                    {s.clientLabel && s.clientLabel !== s.label ? (
                      <span className="ord-flow-bubble__step-sub">Cliente: {s.clientLabel}</span>
                    ) : null}
                  </span>
                  {active ? <span className="ord-flow-bubble__step-now">Actual</span> : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
