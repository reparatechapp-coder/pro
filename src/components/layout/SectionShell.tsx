import type { ReactNode } from 'react';
import { SectionNav, type SectionNavItem } from './SectionNav';

export interface SectionShellNavConfig {
  variant: 'steps' | 'pills';
  items: SectionNavItem[];
  activeId: string;
  onSelect: (id: string) => void;
  trailing?: ReactNode;
  progress?: number;
  ariaLabel?: string;
}

interface SectionShellProps {
  banner?: ReactNode;
  /** Alertas / banners secundarios (CSAT, SLA, stock bajo…) */
  alerts?: ReactNode;
  /** Bloque superior del deck: progreso de orden, KPIs, etc. */
  chrome?: ReactNode;
  nav?: SectionShellNavConfig;
  /** Fila bajo el nav (modo rápida/completa, filtros…) */
  toolbar?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function SectionShell({
  banner,
  alerts,
  chrome,
  nav,
  toolbar,
  children,
  className = '',
}: SectionShellProps) {
  const hasDeck = Boolean(chrome || nav || toolbar);

  return (
    <div className={['rt-section-shell', className].filter(Boolean).join(' ')}>
      {banner}

      {alerts ? <div className="rt-section-shell__alerts">{alerts}</div> : null}

      {hasDeck ? (
        <div className="rt-section-shell__deck">
          <div className="rt-section-shell__deck-shine" aria-hidden="true" />
          {chrome ? <div className="rt-section-shell__chrome">{chrome}</div> : null}
          {nav ? (
            <SectionNav
              variant={nav.variant}
              items={nav.items}
              activeId={nav.activeId}
              onSelect={nav.onSelect}
              trailing={nav.trailing}
              progress={nav.progress}
              ariaLabel={nav.ariaLabel}
            />
          ) : null}
          {toolbar ? <div className="rt-section-shell__toolbar">{toolbar}</div> : null}
        </div>
      ) : null}

      <div className="rt-section-shell__body">{children}</div>
    </div>
  );
}
