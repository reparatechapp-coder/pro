import type { ProfileStatus } from '../../profiles';
import { flowIdFromStatus, statusFromFlowId } from '../../lib/orderFlow';

export { flowIdFromStatus, statusFromFlowId };

interface Props {
  steps: ProfileStatus[];
  currentId: string;
  variant?: 'client' | 'shop';
  /** Taller: clic en etapa para cambiar estado (según perfil del sector) */
  interactive?: boolean;
  busy?: boolean;
  onSelectStep?: (flowId: string, label: string) => void;
  /** Oculta el resumen duplicado en móvil si el padre ya lo muestra */
  hideMobileSummary?: boolean;
}

export function StatusStepper({
  steps,
  currentId,
  variant = 'shop',
  interactive = false,
  busy = false,
  onSelectStep,
  hideMobileSummary = false,
}: Props) {
  const idx = Math.max(0, steps.findIndex((s) => s.id === currentId));
  const current = steps[idx];
  const currentLabel =
    current && (variant === 'client' ? (current.clientLabel ?? current.label) : current.label);

  function pickStep(flowId: string, label: string, isActive: boolean) {
    if (!interactive || busy || isActive || !onSelectStep) return;
    onSelectStep(flowId, label);
  }

  return (
    <>
      <div className="rt-status-stepper-desktop hidden w-full items-start gap-0 overflow-x-auto overflow-y-visible py-1 md:flex">
        {steps.map((s, i) => {
          const done = i < idx;
          const active = i === idx;
          const label = variant === 'client' ? (s.clientLabel ?? s.label) : s.label;
          const canClick = interactive && !busy && !active;

          return (
            <div key={s.id} className="flex min-w-[4.5rem] flex-1 flex-col items-center">
              <div className="flex w-full items-center py-1.5">
                <div
                  className={`h-1 flex-1 rounded-full ${i === 0 ? 'opacity-0' : done || active ? 'bg-brand-500' : 'bg-ink-200 dark:bg-surface-border'}`}
                />
                <span className="flex shrink-0 items-center justify-center p-1">
                  <button
                    type="button"
                    disabled={!canClick}
                    title={canClick ? `Cambiar a: ${label}` : active ? 'Estado actual' : label}
                    onClick={() => pickStep(s.id, s.label, active)}
                    className={`rt-status-stepper__node${active ? ' rt-status-stepper__node--on' : ''}${done ? ' rt-status-stepper__node--done' : ''}${canClick ? ' rt-status-stepper__node--click' : ''}`}
                  >
                    {done ? '✓' : i + 1}
                  </button>
                </span>
                <div
                  className={`h-1 flex-1 rounded-full ${i === steps.length - 1 ? 'opacity-0' : done ? 'bg-brand-500' : 'bg-ink-200 dark:bg-surface-border'}`}
                />
              </div>
              <button
                type="button"
                disabled={!canClick}
                onClick={() => pickStep(s.id, s.label, active)}
                className={`mt-1 max-w-full px-1 text-center text-[10px] font-semibold leading-tight transition-colors ${
                  active
                    ? 'text-brand-700 dark:text-brand-300'
                    : done
                      ? 'text-ink-600 dark:text-ink-300'
                      : 'text-ink-400'
                }${canClick ? ' cursor-pointer hover:text-brand-600' : 'cursor-default'}`}
              >
                {label}
              </button>
            </div>
          );
        })}
      </div>

      <div className="rt-status-stepper-mobile md:hidden">
        {!hideMobileSummary ? (
          <p className="rt-status-stepper-mobile__summary">
            Paso <strong>{idx + 1}</strong> de {steps.length}
            {currentLabel ? (
              <>
                {' '}
                · <span className="text-brand-700 dark:text-brand-300">{currentLabel}</span>
              </>
            ) : null}
          </p>
        ) : null}
        <ol className="rt-status-stepper-mobile__list" aria-label="Etapas de la reparación">
          {steps.map((s, i) => {
            const done = i < idx;
            const active = i === idx;
            const label = variant === 'client' ? (s.clientLabel ?? s.label) : s.label;
            const canClick = interactive && !busy && !active;

            if (interactive) {
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    disabled={!canClick}
                    onClick={() => pickStep(s.id, s.label, active)}
                    className={`rt-status-stepper-mobile__item w-full text-left${active ? ' rt-status-stepper-mobile__item--active' : ''}${done ? ' rt-status-stepper-mobile__item--done' : ''}${canClick ? ' rt-status-stepper-mobile__item--click' : ''}`}
                  >
                    <span className="rt-status-stepper-mobile__badge" aria-hidden="true">
                      {done ? '✓' : i + 1}
                    </span>
                    <span className="rt-status-stepper-mobile__label">{label}</span>
                    {active ? (
                      <span className="rt-status-stepper-mobile__now">Ahora</span>
                    ) : done ? (
                      <span className="rt-status-stepper-mobile__done-tag">Listo</span>
                    ) : canClick ? (
                      <span className="rt-status-stepper-mobile__tap">Cambiar</span>
                    ) : null}
                  </button>
                </li>
              );
            }

            return (
              <li
                key={s.id}
                className={`rt-status-stepper-mobile__item${active ? ' rt-status-stepper-mobile__item--active' : ''}${done ? ' rt-status-stepper-mobile__item--done' : ''}`}
              >
                <span className="rt-status-stepper-mobile__badge" aria-hidden="true">
                  {done ? '✓' : i + 1}
                </span>
                <span className="rt-status-stepper-mobile__label">{label}</span>
                {active ? (
                  <span className="rt-status-stepper-mobile__now">Ahora</span>
                ) : done ? (
                  <span className="rt-status-stepper-mobile__done-tag">Listo</span>
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}
