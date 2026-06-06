export type KpiTone = 'amber' | 'rose' | 'emerald';

export interface KpiMetric {
  id: string;
  label: string;
  value: string;
  hint?: string;
  tone?: KpiTone;
}

export interface KpiGroup {
  title: string;
  metrics: KpiMetric[];
}

interface Props {
  groups: KpiGroup[];
}

function toneClass(tone?: KpiTone): string {
  if (!tone) return '';
  return `rt-kpi-cell__val--${tone}`;
}

export function ExecutiveKpiBoard({ groups }: Props) {
  return (
    <section className="rt-card rt-kpi-board">
      {groups.map((group, idx) => (
        <div
          key={group.title}
          className={`rt-kpi-board__group${idx < groups.length - 1 ? ' rt-kpi-board__group--sep' : ''}`}
        >
          <div className="rt-kpi-board__head">
            <span className="rt-kpi-board__head-bar" aria-hidden="true" />
            <h2 className="rt-kpi-board__title">{group.title}</h2>
          </div>
          <div
            className="rt-kpi-board__grid"
            data-cols={String(Math.min(group.metrics.length, 5))}
          >
            {group.metrics.map((m) => (
              <div key={m.id} className="rt-kpi-cell">
                <span className="rt-kpi-cell__label">{m.label}</span>
                <div className="rt-kpi-cell__row">
                  <span className={`rt-kpi-cell__val ${toneClass(m.tone)}`}>{m.value}</span>
                  {m.hint ? <span className="rt-kpi-cell__hint">{m.hint}</span> : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
