import type { ReactNode } from 'react';

export interface SectionNavItem {
  id: string;
  label: string;
  title?: string;
  badge?: string | number;
  disabled?: boolean;
}

interface SectionNavProps {
  variant: 'steps' | 'pills';
  items: SectionNavItem[];
  activeId: string;
  onSelect: (id: string) => void;
  /** Texto o chip a la derecha (ej. ID de orden) */
  trailing?: ReactNode;
  /** 0–1 — barra de progreso bajo pestañas tipo steps */
  progress?: number;
  ariaLabel?: string;
  className?: string;
}

export function SectionNav({
  variant,
  items,
  activeId,
  onSelect,
  trailing,
  progress,
  ariaLabel = 'Sección',
  className = '',
}: SectionNavProps) {
  const activeIndex = Math.max(0, items.findIndex((i) => i.id === activeId));
  const progressPct =
    progress ?? (items.length > 1 ? (activeIndex + 1) / items.length : 1);

  if (variant === 'pills') {
    return (
      <nav
        className={['rt-section-nav', 'rt-section-nav--pills', className].filter(Boolean).join(' ')}
        aria-label={ariaLabel}
      >
        <div className="rt-section-nav__pills">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              title={item.title ?? item.label}
              disabled={item.disabled}
              onClick={() => onSelect(item.id)}
              className={`rt-section-nav__pill${activeId === item.id ? ' rt-section-nav__pill--on' : ''}`}
            >
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge !== '' ? (
                <span className="rt-section-nav__badge">{item.badge}</span>
              ) : null}
            </button>
          ))}
        </div>
        {trailing ? <div className="rt-section-nav__trail">{trailing}</div> : null}
      </nav>
    );
  }

  return (
    <nav
      className={['rt-section-nav', 'rt-section-nav--steps', className].filter(Boolean).join(' ')}
      aria-label={ariaLabel}
    >
      <div className="rt-section-nav__inner">
        <div className="rt-section-nav__track">
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              title={item.title ?? item.label}
              disabled={item.disabled}
              onClick={() => onSelect(item.id)}
              className={`rt-section-nav__step${activeId === item.id ? ' rt-section-nav__step--on' : ''}${
                i < activeIndex ? ' rt-section-nav__step--done' : ''
              }`}
            >
              <span className="rt-section-nav__step-n" aria-hidden="true">
                {i + 1}
              </span>
              <span className="rt-section-nav__step-lbl">{item.label}</span>
            </button>
          ))}
        </div>
        {trailing ? <div className="rt-section-nav__trail">{trailing}</div> : null}
      </div>
      <div
        className="rt-section-nav__progress"
        role="progressbar"
        aria-valuenow={Math.round(progressPct * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progreso en el flujo"
      >
        <span
          className="rt-section-nav__progress-fill"
          style={{ width: `${Math.min(100, Math.max(4, progressPct * 100))}%` }}
        />
      </div>
    </nav>
  );
}
