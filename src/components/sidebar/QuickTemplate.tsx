import { formatCurrency } from '../../data/catalog';

import { useActiveProfile } from '../../profiles';

import { profileServiceTemplates } from '../../profiles/catalog';

import type { DeviceType, RepairTemplate } from '../../types/order';



interface Props {

  selectedId: string;

  deviceType: DeviceType;

  onSelect: (template: RepairTemplate) => void;

  embedded?: boolean;

  layout?: 'grid' | 'list';

}



export function QuickTemplate({

  selectedId,

  deviceType,

  onSelect,

  embedded = false,

  layout = 'grid',

}: Props) {

  const profile = useActiveProfile();

  const templates = profileServiceTemplates(profile, deviceType);

  if (templates.length === 0) return null;



  const title = (

    <>

      {!embedded ? (

        <h3 className="rt-section-title mb-1">

          <span>⚡</span> Servicio rápido

        </h3>

      ) : (

        <p className="ord-tools__section-title">Servicio rápido</p>

      )}

      {!embedded ? (

        <p className="mb-3 text-[12px] text-ink-500">

          Un clic rellena falla, trabajo y presupuesto sugerido.

        </p>

      ) : null}

    </>

  );



  const list = (

    <div className={layout === 'list' ? 'ord-svc-list' : 'grid grid-cols-2 gap-2'}>

      {templates.map((t) => {

        const active = selectedId === t.id;

        if (layout === 'list') {

          return (

            <button

              key={t.id}

              type="button"

              onClick={() => onSelect(t)}

              className={`ord-svc-list__item${active ? ' ord-svc-list__item--on' : ''}`}

            >

              <span className="ord-svc-list__ico" aria-hidden="true">

                {t.icon}

              </span>

              <span className="ord-svc-list__text">{t.label}</span>

              {t.budget ? (

                <span className="ord-svc-list__price">{formatCurrency(t.budget)}</span>

              ) : null}

            </button>

          );

        }

        return (

          <button

            key={t.id}

            type="button"

            onClick={() => onSelect(t)}

            className={`flex flex-col gap-1 rounded-xl border p-2.5 text-left transition-all ${

              active

                ? 'border-brand-500 bg-brand-50 shadow-card dark:bg-brand-500/15'

                : 'border-ink-200 bg-white hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-card dark:border-surface-border dark:bg-surface-elevated'

            }`}

          >

            <span className="text-lg leading-none">{t.icon}</span>

            <span className="text-[12px] font-semibold leading-tight text-ink-800 dark:text-ink-100">

              {t.label}

            </span>

            {t.budget ? (

              <span className="mt-0.5 text-[11px] font-bold text-brand-600 dark:text-brand-300">

                {formatCurrency(t.budget)}

              </span>

            ) : null}

          </button>

        );

      })}

    </div>

  );



  if (embedded) {

    return (

      <div>

        {title}

        {list}

      </div>

    );

  }



  return (

    <section className="rt-card p-4">

      {title}

      {list}

    </section>

  );

}

