import type { ReactNode } from 'react';
import type { IntakeMobileTabDef, IntakeMobileTabId } from '../../lib/intakeMobileTabs';

export type { IntakeMobileTabId } from '../../lib/intakeMobileTabs';

interface TabsProps {
  tabs: IntakeMobileTabDef[];
  active: IntakeMobileTabId;
  onChange: (id: IntakeMobileTabId) => void;
  done?: Partial<Record<IntakeMobileTabId, boolean>>;
  canOpen?: (id: IntakeMobileTabId) => boolean;
  onBlocked?: (id: IntakeMobileTabId) => void;
}

export function OrderIntakeMobileTabs({
  tabs,
  active,
  onChange,
  done,
  canOpen,
  onBlocked,
}: TabsProps) {
  return (
    <nav className="ord-intake-tabbar" aria-label="Pasos de nueva orden">
      {tabs.map((t) => {
        const on = active === t.id;
        const complete = done?.[t.id];
        const locked = canOpen ? !canOpen(t.id) && !on : false;
        return (
          <button
            key={t.id}
            type="button"
            id={`ord-intake-tab-${t.id}`}
            className={`ord-intake-tabbar__btn${on ? ' ord-intake-tabbar__btn--on' : ''}${complete ? ' ord-intake-tabbar__btn--done' : ''}${locked ? ' ord-intake-tabbar__btn--locked' : ''}`}
            aria-current={on ? 'step' : undefined}
            aria-disabled={locked || undefined}
            onClick={() => {
              if (canOpen && !canOpen(t.id)) {
                onBlocked?.(t.id);
                return;
              }
              onChange(t.id);
            }}
          >
            <span className="ord-intake-tabbar__num" aria-hidden="true">
              {t.id}
            </span>
            <span className="ord-intake-tabbar__ico" aria-hidden="true">
              {t.icon}
            </span>
            <span className="ord-intake-tabbar__lbl">{t.shortLabel}</span>
          </button>
        );
      })}
    </nav>
  );
}

interface PanelProps {
  id: IntakeMobileTabId;
  active: IntakeMobileTabId;
  isMobile: boolean;
  children: ReactNode;
  className?: string;
}

export function IntakeMobilePanel({ id, active, isMobile, children, className = '' }: PanelProps) {
  if (!isMobile) return <>{children}</>;
  const open = active === id;
  return (
    <div
      className={`ord-intake-panel ${className}${open ? ' ord-intake-panel--open' : ''}`}
      hidden={!open}
      id={`ord-intake-panel-${id}`}
      role="tabpanel"
      aria-labelledby={`ord-intake-tab-${id}`}
    >
      {children}
    </div>
  );
}
