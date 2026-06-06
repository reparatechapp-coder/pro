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

export function ReceptionTimerBar({ orderId, savedDurationSeconds }: Props) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (savedDurationSeconds != null) return;
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [savedDurationSeconds]);

  if (savedDurationSeconds != null) {
    const kpi = receptionKpiLabel(savedDurationSeconds);
    return (
      <div
        className={`rt-timer-bar rt-timer-bar--done ${
          kpi.tone === 'great'
            ? 'rt-timer-bar--great'
            : kpi.tone === 'bad'
              ? 'rt-timer-bar--bad'
              : ''
        }`}
      >
        <span className="text-2xl">⏱️</span>
        <div>
          <p className="text-xs font-bold uppercase tracking-wide opacity-80">Tiempo recepción</p>
          <p className="text-xl font-black tabular-nums">
            {formatReceptionDuration(savedDurationSeconds)}
          </p>
          <p className="text-sm font-semibold">{kpi.label}</p>
        </div>
      </div>
    );
  }

  const active = getActiveReceptionTimer(orderId);
  if (!active) return null;

  const seconds = elapsedSecondsSince(active.startedAt);
  const tone = receptionTimerTone(seconds);
  void tick;

  const toneCls =
    tone === 'bad'
      ? '!bg-rose-600 !text-white'
      : tone === 'warn'
        ? '!bg-amber-500 !text-white'
        : '';
  const hint =
    tone === 'bad'
      ? 'Más de 120 s — busca dónde hay fricción'
      : tone === 'warn'
        ? 'Pasaste 90 s — intenta cerrar pronto'
        : 'Meta piloto: menos de 90 segundos';

  return (
    <div className={`rt-timer-bar rt-timer-bar--live ${toneCls}`}>
      <span className="relative flex h-3 w-3">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-70" />
        <span className="relative inline-flex h-3 w-3 rounded-full bg-white" />
      </span>
      <div>
        <p className="text-xs font-bold uppercase tracking-wide">⏱ Cronómetro activo</p>
        <p className="text-2xl font-black tabular-nums">{formatClock(seconds)}</p>
        <p className="text-xs opacity-90">{hint}</p>
      </div>
    </div>
  );
}
