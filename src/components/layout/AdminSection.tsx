import type { ReactNode } from 'react';

type BarTone = 'indigo' | 'green' | 'amber' | 'rose' | 'sky' | 'violet';

interface Props {
  title: string;
  hint?: string;
  barTone?: BarTone;
  meta?: ReactNode;
  bodyClassName?: string;
  children: ReactNode;
  id?: string;
}

const BAR_CLASS: Record<BarTone, string> = {
  indigo: 'adm-bar',
  green: 'adm-bar adm-bar--green',
  amber: 'adm-bar adm-bar--amber',
  rose: 'adm-bar adm-bar--rose',
  sky: 'adm-bar adm-bar--sky',
  violet: 'adm-bar adm-bar--violet',
};

export function AdminSection({
  title,
  hint,
  barTone = 'indigo',
  meta,
  bodyClassName = 'adm-body',
  children,
  id,
}: Props) {
  return (
    <section className="rt-card adm-panel" id={id}>
      <header className="adm-head">
        <div className="adm-head-main">
          <span className={BAR_CLASS[barTone]} aria-hidden="true" />
          <div>
            <h2 className="adm-title">{title}</h2>
            {hint ? <p className="adm-hint">{hint}</p> : null}
          </div>
        </div>
        {meta ? <span className="adm-meta">{meta}</span> : null}
      </header>
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}
