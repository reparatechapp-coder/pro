import { useState } from 'react';
import type { RepairOrder } from '../../types/database';
import { patchBiciTestRideFields } from '../../services/biciTestRide';
import { isBiciOrder } from '../../lib/biciTestRide';

interface Props {
  order: RepairOrder;
  disabled?: boolean;
  onUpdated?: (order: RepairOrder) => void;
}

export function BiciTestRidePanel({ order, disabled, onUpdated }: Props) {
  const [busy, setBusy] = useState(false);

  if (!isBiciOrder(order) && !order.test_ride_required) return null;

  async function save(patch: Parameters<typeof patchBiciTestRideFields>[1]) {
    setBusy(true);
    try {
      const next = await patchBiciTestRideFields(order.id, patch);
      if (next) onUpdated?.(next);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="bici-qc rt-card">
      <header className="bici-qc__head">
        <div>
          <p className="rt-eyebrow bici-qc__eyebrow">Control de calidad</p>
          <h3 className="bici-qc__title">Test ride</h3>
        </div>
        <span className="bici-qc__badge">🚲 QC bici</span>
      </header>
      <p className="bici-qc__hint">
        Antes de entregar, el técnico debe realizar una prueba de ruta y confirmar frenos, cambios y
        estabilidad.
      </p>
      <label className="bici-qc__check">
        <input
          type="checkbox"
          checked={Boolean(order.test_ride_required)}
          disabled={disabled || busy}
          onChange={(e) =>
            void save({
              test_ride_required: e.target.checked,
              ...(e.target.checked ? {} : { test_ride_completed_at: null, test_ride_completed: false }),
            })
          }
        />
        <span>Requiere test ride</span>
      </label>
      {order.test_ride_required && (
        <label className="bici-qc__check bici-qc__check--done">
          <input
            type="checkbox"
            checked={Boolean(order.test_ride_completed_at)}
            disabled={disabled || busy}
            onChange={(e) =>
              void save({
                test_ride_completed: e.target.checked,
                test_ride_completed_at: e.target.checked
                  ? order.test_ride_completed_at ?? new Date().toISOString()
                  : null,
              })
            }
          />
          <span>Test ride realizado</span>
          {order.test_ride_completed_at && (
            <span className="bici-qc__stamp">
              {new Date(order.test_ride_completed_at).toLocaleString('es-CO', {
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
