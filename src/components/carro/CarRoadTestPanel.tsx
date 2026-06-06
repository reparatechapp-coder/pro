import { useState } from 'react';
import type { RepairOrder } from '../../types/database';
import { patchCarRoadTestFields } from '../../services/carRoadTest';
import { isMotoOrder, needsRoadTestQc } from '../../lib/carRoadTest';

interface Props {
  order: RepairOrder;
  disabled?: boolean;
  onUpdated?: (order: RepairOrder) => void;
}

export function CarRoadTestPanel({ order, disabled, onUpdated }: Props) {
  const [busy, setBusy] = useState(false);

  if (!needsRoadTestQc(order) && !order.road_test_required) return null;

  const isMoto = isMotoOrder(order);
  const title = isMoto ? 'Prueba de manejo' : 'Prueba de ruta';
  const badge = isMoto ? '🏍️ QC moto' : '🚗 QC auto';
  const hint = isMoto
    ? 'Validación final antes de entrega: frenos, embrague, aceleración y estabilidad en manejo.'
    : 'Validación final antes de entrega: frenos, dirección, vibraciones y comportamiento en conducción.';
  const requireLabel = isMoto ? 'Requiere prueba de manejo' : 'Requiere prueba de ruta';
  const doneLabel = isMoto ? 'Prueba de manejo realizada' : 'Prueba de ruta realizada';

  async function save(patch: Parameters<typeof patchCarRoadTestFields>[1]) {
    setBusy(true);
    try {
      const next = await patchCarRoadTestFields(order.id, patch);
      if (next) onUpdated?.(next);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="car-qc rt-card">
      <header className="car-qc__head">
        <div>
          <p className="rt-eyebrow car-qc__eyebrow">Control de calidad</p>
          <h3 className="car-qc__title">{title}</h3>
        </div>
        <span className="car-qc__badge">{badge}</span>
      </header>
      <p className="car-qc__hint">{hint}</p>
      <label className="car-qc__check">
        <input
          type="checkbox"
          checked={Boolean(order.road_test_required)}
          disabled={disabled || busy}
          onChange={(e) =>
            void save({
              road_test_required: e.target.checked,
              ...(e.target.checked
                ? {}
                : { road_test_completed_at: null, road_test_completed: false }),
            })
          }
        />
        <span>{requireLabel}</span>
      </label>
      {order.road_test_required && (
        <label className="car-qc__check car-qc__check--done">
          <input
            type="checkbox"
            checked={Boolean(order.road_test_completed_at)}
            disabled={disabled || busy}
            onChange={(e) =>
              void save({
                road_test_completed: e.target.checked,
                road_test_completed_at: e.target.checked
                  ? order.road_test_completed_at ?? new Date().toISOString()
                  : null,
              })
            }
          />
          <span>{doneLabel}</span>
          {order.road_test_completed_at && (
            <span className="car-qc__stamp">
              {new Date(order.road_test_completed_at).toLocaleString('es-CO', {
                dateStyle: 'short',
                timeStyle: 'short',
              })}
            </span>
          )}
        </label>
      )}
    </section>
  );
}
