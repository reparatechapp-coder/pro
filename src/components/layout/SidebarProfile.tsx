import { useEffect, useRef, useState } from 'react';
import type { UserRole } from '../../types/database';
import { roleLabel } from '../../lib/permissions';

interface SidebarProfileProps {
  orgName?: string;
  userName?: string;
  userRole?: UserRole;
  dark: boolean;
  onToggleTheme: () => void;
  onSignOut?: () => void;
}

export function SidebarProfile({
  orgName,
  userName,
  userRole,
  dark,
  onToggleTheme,
  onSignOut,
}: SidebarProfileProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const initials = (userName ?? orgName ?? 'RT')
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  return (
    <div className="cc-profile cc-profile--workshop" ref={rootRef}>
      <button
        type="button"
        className="cc-profile__btn"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span className="cc-profile__avatar" aria-hidden="true">
          {initials}
        </span>
        <span className="cc-profile__text">
          <span className="cc-profile__name">{userName ?? orgName ?? 'Usuario'}</span>
          <span className="cc-profile__role">
            {userRole ? roleLabel(userRole) : 'Usuario'}
          </span>
        </span>
        <svg className="cc-profile__chev" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M6 12l4-4 4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div className="cc-profile__menu" role="menu">
          <button
            type="button"
            role="menuitem"
            className="cc-profile__item"
            onClick={() => {
              onToggleTheme();
              setOpen(false);
            }}
          >
            {dark ? 'Modo claro' : 'Modo oscuro'}
          </button>
          {onSignOut && (
            <button
              type="button"
              role="menuitem"
              className="cc-profile__item cc-profile__item--danger"
              onClick={() => {
                onSignOut();
                setOpen(false);
              }}
            >
              Cerrar sesión
            </button>
          )}
        </div>
      )}
    </div>
  );
}
