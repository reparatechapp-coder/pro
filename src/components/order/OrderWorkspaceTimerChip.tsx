import { useEffect, useState } from 'react';
import {
  elapsedSecondsSince,
  formatClock,
  formatReceptionDuration,
  getActiveReceptionTimer,
  receptionKpiLabel,
  receptionTimerTone,
} from '../../lib/receptionTimer';

interface Props {
  orderId: string;
  savedDurationSeconds?: number | null;
}

/** Cronómetro en chip compacto para la cabecera de orden. */
export function OrderWorkspaceTimerChip({ orderId, savedDurationSeconds }: Props) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (savedDurationSeconds != null) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [savedDurationSeconds]);

  if (savedDurationSeconds != null) {
    const kpi = receptionKpiLabel(savedDurationSeconds);
    const tone =
      kpi.tone === 'great' ? '' : kpi.tone === 'bad' ? ' rt-ord-top__timer--bad' : '';
    return (
      <span className={`rt-ord-top__timer${tone}`} title={kpi.label}>
        ⏱ {formatReceptionDuration(savedDurationSeconds)}
      </span>
    );
  }

  const active = getActiveReceptionTimer(orderId);
  if (!active) return null;

  const seconds = elapsedSecondsSince(active.startedAt);
  const tone = receptionTimerTone(seconds);
  void tick;

  const toneCls =
    tone === 'bad'
      ? ' rt-ord-top__timer--bad'
      : tone === 'warn'
        ? ' rt-ord-top__timer--warn'
        : ' rt-ord-top__timer--live';

  return (
    <span className={`rt-ord-top__timer${toneCls}`} title="Cronómetro de recepción">
      ⏱ {formatClock(seconds)}
    </span>
  );
}
