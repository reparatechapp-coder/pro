import type { ReactNode } from 'react';
import type { OrderWorkspaceTab } from '../../types/order';
export interface OrderWorkspaceNavTab {
  id: string;
  label: string;
  title: string;
}

interface Props {
  orderNumber: string;
  profileName: string;
  profileIcon?: string;
  tabs: OrderWorkspaceNavTab[];
  activeTab: OrderWorkspaceTab;
  onSelectTab: (id: OrderWorkspaceTab) => void;
  /** Cronómetro compacto (recepción) */
  timerSlot?: ReactNode;
  /** Estado de reparación (Firestore) */
  statusLabel?: string | null;
  flowOpen?: boolean;
  onToggleFlow?: () => void;
}

export function OrderWorkspaceTop({
  orderNumber,
  profileName,
  profileIcon,
  tabs,
  activeTab,
  onSelectTab,
  timerSlot,
  statusLabel,
  flowOpen,
  onToggleFlow,
}: Props) {
  return (
    <header className="rt-ord-top">
      <div className="rt-ord-top__meta">
        <div className="rt-ord-top__id">
          <span className="rt-ord-top__hash">Orden</span>
          <span className="rt-ord-top__num">#{orderNumber}</span>
          {profileIcon ? (
            <span className="rt-ord-top__sector" title={profileName}>
              <span aria-hidden="true">{profileIcon}</span>
              <span className="rt-ord-top__sector-name">{profileName}</span>
            </span>
          ) : null}
        </div>

        <div className="rt-ord-top__tools">
          {timerSlot}
          {statusLabel && onToggleFlow ? (
            <button
              type="button"
              className={`rt-ord-top__flow-btn${flowOpen ? ' rt-ord-top__flow-btn--open' : ''}`}
              onClick={onToggleFlow}
              aria-expanded={flowOpen}
            >
              <span className="rt-ord-top__flow-lbl">Estado</span>
              <span className="rt-ord-top__flow-val">{statusLabel}</span>
              <span className="rt-ord-top__flow-chev" aria-hidden="true">
                ▾
              </span>
            </button>
          ) : null}
        </div>
      </div>

      <nav className="rt-ord-top__nav" aria-label="Pasos de la orden">
        {tabs.map((t, i) => (
          <button
            key={t.id}
            type="button"
            title={t.title}
            aria-current={activeTab === t.id ? 'step' : undefined}
            onClick={() => onSelectTab(t.id as OrderWorkspaceTab)}
            className={`rt-ord-top__step${activeTab === t.id ? ' rt-ord-top__step--on' : ''}`}
          >
            <span className="rt-ord-top__step-n">{i + 1}</span>
            <span className="rt-ord-top__step-t">{t.label}</span>
          </button>
        ))}
      </nav>

    </header>
  );
}
