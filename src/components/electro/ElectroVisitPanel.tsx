import { useState } from 'react';
import type { RepairOrder } from '../../types/database';
import { patchElectroVisitFields } from '../../services/electroVisits';
import { orderOnSite } from '../../lib/electroVisits';

interface Props {
  order: RepairOrder;
  disabled?: boolean;
  onUpdated?: (order: RepairOrder) => void;
}

function formatVisitDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toISOString().slice(0, 16);
}

export function ElectroVisitPanel({ order, disabled, onUpdated }: Props) {
  const onSite = orderOnSite(order);
  const [busy, setBusy] = useState(false);
  const [scheduledLocal, setScheduledLocal] = useState(formatVisitDate(order.second_visit_scheduled_at));

  if (!onSite && !order.visit_required) return null;

  async function save(patch: Parameters<typeof patchElectroVisitFields>[1]) {
    setBusy(true);
    try {
      const next = await patchElectroVisitFields(order.id, patch);
      if (next) onUpdated?.(next);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="electro-visits rt-card">
      <header className="electro-visits__head">
        <div>
          <p className="rt-eyebrow electro-visits__eyebrow">Servicio a domicilio</p>
          <h3 className="electro-visits__title">Visitas técnicas</h3>
        </div>
        <span className="electro-visits__badge">🚚 Domicilio</span>
      </header>

      <ol className="electro-visits__timeline">
        <li className={`electro-visits__step${order.visit_completed ? ' electro-visits__step--done' : ''}`}>
          <div className="electro-visits__step-head">
            <strong>Visita 1 — Diagnóstico</strong>
            {order.visit_completed && <span className="electro-visits__done-tag">Completada</span>}
          </div>
          <p className="electro-visits__hint">
            Primera visita en el domicilio del cliente para revisar el equipo.
          </p>
          <label className="electro-visits__check">
            <input
              type="checkbox"
              checked={Boolean(order.visit_completed)}
              disabled={disabled || busy}
              onChange={(e) =>
                void save({
                  visit_required: true,
                  visit_completed: e.target.checked,
                  visit_completed_at: e.target.checked
                    ? order.visit_completed_at ?? new Date().toISOString()
                    : null,
                })
              }
            />
            <span>Visita de diagnóstico realizada</span>
          </label>
        </li>

        <li
          className={`electro-visits__step${
            order.second_visit_completed_at ? ' electro-visits__step--done' : ''
          }${order.second_visit_required ? ' electro-visits__step--active' : ''}`}
        >
          <div className="electro-visits__step-head">
            <strong>Visita 2 — Instalación / cierre</strong>
            {order.second_visit_completed_at && (
              <span className="electro-visits__done-tag">Completada</span>
            )}
          </div>
          <p className="electro-visits__hint">
            Tras aprobar y recibir el repuesto, agenda la segunda visita para cerrar el servicio.
          </p>

          <label className="electro-visits__check">
            <input
              type="checkbox"
              checked={Boolean(order.second_visit_required)}
              disabled={disabled || busy}
              onChange={(e) =>
                void save({
                  second_visit_required: e.target.checked,
                  ...(e.target.checked ? {} : { second_visit_scheduled_at: null }),
                })
              }
            />
            <span>Requiere segunda visita</span>
          </label>

          {order.second_visit_required && (
            <div className="electro-visits__schedule">
              <label className="electro-visits__field">
                <span className="rt-label">Fecha programada</span>
                <input
                  type="datetime-local"
                  className="rt-input"
                  value={scheduledLocal}
                  disabled={disabled || busy}
                  onChange={(e) => setScheduledLocal(e.target.value)}
                  onBlur={() => {
                    if (!scheduledLocal) return;
                    const iso = new Date(scheduledLocal).toISOString();
                    void save({ second_visit_scheduled_at: iso });
                  }}
                />
              </label>
              <label className="electro-visits__check">
                <input
                  type="checkbox"
                  checked={Boolean(order.second_visit_completed_at)}
                  disabled={disabled || busy}
                  onChange={(e) =>
                    void save({
                      second_visit_completed_at: e.target.checked
                        ? order.second_visit_completed_at ?? new Date().toISOString()
                        : null,
                    })
                  }
                />
                <span>Segunda visita completada</span>
              </label>
            </div>
          )}
        </li>
      </ol>
    </section>
  );
}
