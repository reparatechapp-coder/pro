import type { AppView } from '../../types/order';
import type { UserRole } from '../../types/database';
import { ReparaTechBrand } from '../brand/ReparaTechBrand';
import { mobileNavViewsForRole, navLabelForView, roleShortLabel, normalizeRole } from '../../lib/permissions';

interface Props {
  view: AppView;
  userRole?: UserRole | string;
  userName?: string;
  userEmail?: string;
  dark: boolean;
  className?: string;
  onToggleTheme: () => void;
  onNavigate: (view: AppView) => void;
  onNewOrder: () => void;
  onSignOut: () => void;
}

function userInitials(name?: string): string {
  const parts = (name ?? 'U').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export function MobileAppChrome({
  view,
  userRole,
  userName,
  userEmail,
  dark,
  className = '',
  onToggleTheme,
  onNavigate,
  onNewOrder,
  onSignOut,
}: Props) {
  const role = normalizeRole(userRole);
  const tabs = mobileNavViewsForRole(role);
  const onOrder = view === 'orden';

  return (
    <header className={`mob-chrome cc-shell-mobile${className ? ` ${className}` : ''}`} aria-label="Cabecera móvil">
      <div className="mob-chrome__top">
        <div className="mob-chrome__brand">
          <ReparaTechBrand size="sm" variant="dark" className="mob-chrome__logo" />
        </div>

        <div className="mob-chrome__top-right">
          <div
            className="mob-chrome__user-pill"
            title={userEmail ? `${userName ?? 'Usuario'} · ${userEmail}` : userName}
            aria-label={`${userName ?? 'Usuario'}, ${roleShortLabel(role)}`}
          >
            <span className="mob-chrome__user-avatar" aria-hidden="true">
              {userInitials(userName)}
            </span>
            <span className={`mob-chrome__user-role mob-chrome__user-role--${role}`}>
              {roleShortLabel(role)}
            </span>
          </div>

          <div className="mob-chrome__actions">
            <button
              type="button"
              className="mob-chrome__icon-btn"
              onClick={onToggleTheme}
              aria-label={dark ? 'Modo claro' : 'Modo oscuro'}
              title={dark ? 'Modo claro' : 'Modo oscuro'}
            >
              {dark ? (
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <circle cx="10" cy="10" r="3.25" stroke="currentColor" strokeWidth="1.5" />
                  <path
                    d="M10 2.5v1.5M10 16v1.5M3.5 10H2M18 10h-1.5M5.05 5.05l-1.06-1.06M16.01 16.01l-1.06-1.06M5.05 14.95l-1.06 1.06M16.01 3.99l-1.06 1.06"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </svg>
              ) : (
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path
                    d="M14.5 11.2a4.5 4.5 0 0 1-6.2-6.2 5 5 0 1 0 6.2 6.2Z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
            <button type="button" className="mob-chrome__exit" onClick={onSignOut}>
              Salir
            </button>
          </div>
        </div>
      </div>

      <nav className="mob-chrome__nav" aria-label="Secciones">
        <div className="mob-chrome__nav-scroll">
          <button
            type="button"
            className={`mob-chrome__new${onOrder ? ' mob-chrome__new--on' : ''}`}
            onClick={onNewOrder}
            aria-current={onOrder ? 'page' : undefined}
          >
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M8 3.25v9.5M3.25 8h9.5" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" />
            </svg>
            Nueva
          </button>
          {tabs.map((id) => (
            <button
              key={id}
              type="button"
              className={`mob-chrome__tab${view === id ? ' mob-chrome__tab--on' : ''}`}
              onClick={() => onNavigate(id)}
              aria-current={view === id ? 'page' : undefined}
            >
              {navLabelForView(id, role)}
            </button>
          ))}
        </div>
      </nav>
    </header>
  );
}
