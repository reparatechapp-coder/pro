import type { SlaState } from '../../lib/sla';
import { formatSlaBadge } from '../../lib/sla';

interface Props {
  sla: SlaState;
  className?: string;
}

export function SlaTimerBadge({ sla, className = '' }: Props) {
  const { label, tone } = formatSlaBadge(sla);
  const toneClass =
    tone === 'bad'
      ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200'
      : tone === 'warn'
        ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-100'
        : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-100';

  return (
    <span
      className={`inline-flex items-center rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${toneClass} ${className}`}
      title={`Límite ${sla.limitHours}h en este estado · lleva ${sla.hoursInStatus}h`}
    >
      {label}
    </span>
  );
}
