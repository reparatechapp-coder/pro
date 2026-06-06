import type { ReceptionValidationResult } from '../../types/reception';

interface Props {
  validation: ReceptionValidationResult;
  checklistDone: boolean;
  photosCount: number;
  photosTotal: number;
  hasSignature: boolean;
}

type State = 'green' | 'yellow' | 'red';

const STATE: Record<
  State,
  {
    title: string;
    sub: string;
    icon: string;
    card: string;
    glow: string;
    iconBox: string;
    bar: string;
    pill: string;
  }
> = {
  green: {
    title: 'Recepción completa',
    sub: 'Todo listo para guardar y generar el acta.',
    icon: '✓',
    card: 'border-emerald-200 bg-white dark:border-emerald-500/30 dark:bg-surface-card',
    glow: 'bg-emerald-400/20',
    iconBox: 'bg-emerald-500 text-white',
    bar: 'bg-emerald-500',
    pill: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  yellow: {
    title: 'Casi listo',
    sub: 'Falta un paso para completar la recepción.',
    icon: '!',
    card: 'border-amber-200 bg-white dark:border-amber-500/30 dark:bg-surface-card',
    glow: 'bg-amber-400/20',
    iconBox: 'bg-amber-500 text-white',
    bar: 'bg-amber-500',
    pill: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  },
  red: {
    title: 'Recepción incompleta',
    sub: 'Completa los requisitos para blindar la orden.',
    icon: '!',
    card: 'border-rose-200 bg-white dark:border-rose-500/30 dark:bg-surface-card',
    glow: 'bg-rose-400/20',
    iconBox: 'bg-rose-500 text-white',
    bar: 'bg-rose-500',
    pill: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  },
};

export function ReceptionSemaphore({ validation, checklistDone, photosCount, photosTotal, hasSignature }: Props) {
  const s = STATE[validation.semaphore];

  const items = [
    { label: 'Checklist del equipo', ok: checklistDone, detail: checklistDone ? 'Completo' : 'Pendiente' },
    { label: 'Fotos de evidencia', ok: photosCount >= photosTotal, detail: `${photosCount}/${photosTotal} fotos` },
    { label: 'Firma del cliente', ok: hasSignature, detail: hasSignature ? 'Firmada' : 'Pendiente' },
  ];
  const done = items.filter((i) => i.ok).length;
  const pct = Math.round((done / items.length) * 100);

  return (
    <div className={`relative overflow-hidden rounded-2xl border-2 p-5 shadow-card ${s.card}`}>
      {/* Fondo decorativo según estado */}
      <div className={`pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full blur-3xl ${s.glow}`} />
      <div className={`pointer-events-none absolute -bottom-12 right-16 h-32 w-32 rounded-full blur-3xl ${s.glow}`} />

      <div className="relative">
        <div className="flex items-center gap-3">
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl font-black shadow-sm ${s.iconBox}`}>
            {s.icon}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-black tracking-tight text-ink-900 dark:text-white">{s.title}</h3>
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${s.pill}`}>
                {done}/{items.length} requisitos
              </span>
            </div>
            <p className="mt-0.5 text-xs text-ink-500 dark:text-slate-400">{s.sub}</p>
          </div>
        </div>

        {/* Barra de progreso */}
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-ink-100 dark:bg-surface-elevated">
          <div className={`h-full rounded-full transition-all duration-300 ${s.bar}`} style={{ width: `${pct}%` }} />
        </div>

        {/* Requisitos en filas claras */}
        <ul className="mt-4 space-y-2">
          {items.map((it) => (
            <li
              key={it.label}
              className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-sm ${
                it.ok
                  ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/25 dark:bg-emerald-500/5'
                  : 'border-ink-200 bg-ink-50/60 dark:border-surface-border dark:bg-surface-elevated'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-black ${
                    it.ok ? 'bg-emerald-500 text-white' : 'bg-ink-200 text-ink-500 dark:bg-surface-border dark:text-slate-400'
                  }`}
                >
                  {it.ok ? '✓' : ''}
                </span>
                <span className={`font-semibold ${it.ok ? 'text-ink-700 dark:text-slate-200' : 'text-ink-500 dark:text-slate-400'}`}>
                  {it.label}
                </span>
              </span>
              <span className={`text-xs font-bold ${it.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-ink-400'}`}>
                {it.detail}
              </span>
            </li>
          ))}
        </ul>

        {validation.missing.length > 0 && validation.semaphore !== 'green' && (
          <p className="mt-3 text-xs font-semibold text-rose-600 dark:text-rose-400">
            Falta para terminar: {validation.missing.join(' · ')}
          </p>
        )}
      </div>
    </div>
  );
}
