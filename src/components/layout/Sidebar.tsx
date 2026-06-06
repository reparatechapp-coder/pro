import type { AppView } from '../../types/order';
import type { UserRole } from '../../types/database';
import { canAccessMoreNavSection, navModuleLabel } from '../../lib/permissions';
import {
  moduleForView,
  modulesForRole,
  moreItemsForRole,
  isMoreView,
  NAV_GROUP_LABELS,
  type NavGroup,
  type NavModule,
  type NavModuleId,
} from '../../lib/navigation';
import { CommandModuleIcon, CommandMoreIcon } from './command-nav-icons';
import { SidebarProfile } from './SidebarProfile';

export type NavBadges = Partial<Record<NavModuleId, number>>;

interface SidebarProps {
  view: AppView;
  userRole?: UserRole;
  badges?: NavBadges;
  dark: boolean;
  open: boolean;
  orgName?: string;
  userName?: string;
  onToggleTheme: () => void;
  onNavigate: (view: AppView) => void;
  onNewOrder: () => void;
  onSignOut?: () => void;
  onClose: () => void;
}

const GROUP_ORDER: NavGroup[] = ['operacion', 'gestion'];

export function Sidebar({
  view,
  userRole,
  badges,
  dark,
  open,
  orgName,
  userName,
  onToggleTheme,
  onNavigate,
  onNewOrder,
  onSignOut,
  onClose,
}: SidebarProps) {
  const modules = modulesForRole(userRole);
  const showMoreSection = canAccessMoreNavSection(userRole);
  const moreItems = showMoreSection ? moreItemsForRole(userRole) : [];
  const activeModule = moduleForView(view);
  const moreActive = isMoreView(view);

  const goModule = (mod: NavModule) => {
    const target = mod.views.find((v) => v === view) ?? mod.defaultView;
    onNavigate(target);
    onClose();
  };

  return (
    <aside className={`cc-sidebar${open ? ' cc-sidebar--open' : ''}`} aria-label="Navegación">
      <button type="button" className="cc-side-new cc-side-new--action" onClick={() => { onNewOrder(); onClose(); }}>
        <svg className="cc-side-new__ico" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M10 5v10M5 10h10" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
        <span>Nueva orden</span>
      </button>

      <nav className="cc-side-nav" aria-label="Módulos">
        {GROUP_ORDER.map((group) => {
          const groupModules = modules.filter((m) => m.group === group);
          if (groupModules.length === 0) return null;
          return (
            <div key={group} className="cc-side-group">
              <div className="cc-side-label">{NAV_GROUP_LABELS[group]}</div>
              {groupModules.map((mod) => (
                <SideItem
                  key={mod.id}
                  active={activeModule === mod.id}
                  count={badges?.[mod.id]}
                  label={navModuleLabel(mod.id, userRole)}
                  onClick={() => goModule(mod)}
                  icon={<CommandModuleIcon module={mod.id} className="cc-side-item__ico" />}
                />
              ))}
            </div>
          );
        })}

        {moreItems.length > 0 && (
          <div className="cc-side-group cc-side-group--more">
            <div className="cc-side-label">Más</div>
            {moreItems.map((item) => (
              <SideItem
                key={`${item.view}-${item.label}`}
                active={view === item.view && !activeModule && moreActive}
                label={item.label}
                onClick={() => {
                  onNavigate(item.view);
                  onClose();
                }}
                icon={<CommandMoreIcon view={item.view} className="cc-side-item__ico" />}
              />
            ))}
          </div>
        )}
      </nav>

      <div className="cc-side-foot">
        <SidebarProfile
          orgName={orgName}
          userName={userName}
          userRole={userRole}
          dark={dark}
          onToggleTheme={onToggleTheme}
          onSignOut={onSignOut}
        />
      </div>
    </aside>
  );
}

function SideItem({
  active,
  count,
  label,
  icon,
  onClick,
}: {
  active: boolean;
  count?: number;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`cc-side-item${active ? ' cc-side-item--on' : ''}`}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
    >
      <span className="cc-side-item__ico-wrap" aria-hidden="true">{icon}</span>
      <span className="cc-side-item__lbl">{label}</span>
      {typeof count === 'number' && count > 0 && (
        <span className="cc-badge">{count > 99 ? '99+' : count}</span>
      )}
    </button>
  );
}
