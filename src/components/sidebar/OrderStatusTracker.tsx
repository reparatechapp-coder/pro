import type { OrderStatus } from '../../types/order';

import { STATUS_STEPS } from '../../data/catalog';



interface Props {

  status: OrderStatus;

  onChange: (status: OrderStatus) => void;

  embedded?: boolean;

  compact?: boolean;

}



const COLOR_MAP = {

  green: 'border-accent-green bg-accent-green/10 text-accent-green',

  blue: 'border-accent-blue bg-accent-blue/10 text-accent-blue',

  orange: 'border-accent-orange bg-accent-orange/10 text-accent-orange',

  purple: 'border-accent-purple bg-accent-purple/10 text-accent-purple',

  yellow: 'border-yellow-500 bg-yellow-500/10 text-yellow-500',

};



export function OrderStatusTracker({ status, onChange, embedded = false, compact = false }: Props) {

  const currentIdx = STATUS_STEPS.findIndex((s) => s.id === status);



  if (embedded && compact) {

    return (

      <div>

        <p className="ord-tools__section-title">Estado de la orden</p>

        <div className="ord-status-compact">

          {STATUS_STEPS.map((step, idx) => {

            const active = step.id === status;

            const done = idx < currentIdx;

            return (

              <button

                key={step.id}

                type="button"

                onClick={() => onChange(step.id)}

                className={`ord-status-compact__btn${active ? ' ord-status-compact__btn--on' : ''}`}

              >

                <span className="ord-status-compact__dot" aria-hidden="true" />

                <span>{step.label}</span>

                {done ? <span className="ml-auto text-[10px] text-ink-400">✓</span> : null}

              </button>

            );

          })}

        </div>

      </div>

    );

  }



  return (

    <section className={embedded ? '' : 'rt-card p-4'}>

      <h3 className="rt-section-title mb-3">

        <span>📋</span> Estado de la orden

      </h3>

      <div className="space-y-2">

        {STATUS_STEPS.map((step, idx) => {

          const active = step.id === status;

          const done = idx < currentIdx;

          const colors = COLOR_MAP[step.color];

          return (

            <button

              key={step.id}

              type="button"

              onClick={() => onChange(step.id)}

              className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-all duration-200 ${

                active

                  ? `${colors} ring-1 ring-current`

                  : done

                    ? 'border-gray-200 bg-gray-50 opacity-80 dark:border-surface-border dark:bg-surface-elevated'

                    : 'border-transparent hover:border-gray-200 dark:hover:border-surface-border'

              }`}

            >

              <span

                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 text-[10px] font-bold ${

                  active || done ? `${colors} border-current` : 'border-gray-300 dark:border-slate-600'

                }`}

              >

                {done ? '✓' : active ? '●' : ''}

              </span>

              <div>

                <div className="text-xs font-black tracking-wide">{step.label}</div>

                <div className="text-[11px] text-gray-500 dark:text-slate-400">{step.description}</div>

              </div>

            </button>

          );

        })}

      </div>

    </section>

  );

}

