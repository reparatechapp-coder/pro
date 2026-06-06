import { useEffect, useState } from 'react';
import type { RepairOrder } from '../../types/database';
import { computeSlaState } from '../../lib/sla';
import { SlaTimerBadge } from '../workboard/SlaTimerBadge';

interface Props {
  order: RepairOrder;
  profileId: string;
}

/** SLA en ficha de orden (F32) — mismo criterio que tablero lista/Kanban. */
export function SlaOrderPanel({ order, profileId }: Props) {
  const [, tick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => tick((n) => n + 1), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const sla = computeSlaState(order, profileId);
  if (!sla) return null;

  const pct =
    sla.limitHours > 0
      ? Math.min(100, Math.round((sla.hoursInStatus / sla.limitHours) * 100))
      : 0;

  return (
    <div
      className={`rt-card flex flex-wrap items-center gap-4 px-4 py-3 ${
        sla.breached ? 'border-rose-200 bg-rose-50/40' : ''
      }`}
    >
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-ink-700">Plazo en este estado (SLA)</p>
        <p className="mt-0.5 text-[11px] text-ink-500">
          Lleva <strong className="font-mono tabular-nums">{sla.hoursInStatus}h</strong> en{' '}
          <span className="font-semibold">{sla.status.replace(/_/g, ' ')}</span> · límite{' '}
          <strong className="font-mono tabular-nums">{sla.limitHours}h</strong>
        </p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-100">
          <div
            className={`h-full rounded-full transition-all ${
              sla.breached ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'
            }`}
            style={{ width: `${Math.min(100, pct)}%` }}
          />
        </div>
      </div>
      <SlaTimerBadge sla={sla} className="px-2.5 py-1 text-xs" />
    </div>
  );
}
