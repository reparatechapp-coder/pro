import type { ReactElement, ReactNode } from 'react';
import type { NavModuleId } from '../../lib/navigation';
import type { AppView } from '../../types/order';

interface IconProps {
  className?: string;
}

function Ico({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <svg
      className={className ?? 'cc-nav-ico'}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const MODULE_ICONS: Record<NavModuleId, (p: IconProps) => ReactElement> = {
  recepcion: (p) => (
    <Ico className={p.className}>
      <path
        d="M5 6.5h10M5 10h7M5 13.5h10"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <rect x="3.5" y="4" width="13" height="12" rx="2" stroke="currentColor" strokeWidth="1.5" />
    </Ico>
  ),
  'centro-tecnico': (p) => (
    <Ico className={p.className}>
      <path
        d="M7.5 4.5 4 7v9h12V7l-3.5-2.5M10 4v3.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M8 11h4M8 14h2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </Ico>
  ),
  clientes: (p) => (
    <Ico className={p.className}>
      <circle cx="8" cy="7.5" r="2.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M4.5 15.5c0-2.2 1.6-3.5 3.5-3.5s3.5 1.3 3.5 3.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path d="M13.5 8h3M13.5 11h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </Ico>
  ),
  inventario: (p) => (
    <Ico className={p.className}>
      <path
        d="M4 7.5 10 4l6 3.5v7L10 18l-6-3.5v-7Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M10 11v7" stroke="currentColor" strokeWidth="1.5" />
    </Ico>
  ),
  finanzas: (p) => (
    <Ico className={p.className}>
      <rect x="3.5" y="5.5" width="13" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10 7.75v4.5" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
      <path
        d="M11.6 9.1c0-.7-.65-1.1-1.6-1.1s-1.6.4-1.6 1.1.65 1.1 1.6 1.1 1.6.45 1.6 1.15-.65 1.15-1.6 1.15-1.6-.45-1.6-1.15"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
    </Ico>
  ),
};

const MORE_ICONS: Partial<Record<AppView, (p: IconProps) => ReactElement>> = {
  piloto: (p) => (
    <Ico className={p.className}>
      <path
        d="M4 14 8 6l4 4 4-6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M4 16h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </Ico>
  ),
  dashboard: (p) => (
    <Ico className={p.className}>
      <path d="M4 16V9.5M10 16V4M16 16v-6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </Ico>
  ),
  plantillas: (p) => (
    <Ico className={p.className}>
      <path
        d="M6 4h8v12H6a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 6 4Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path d="M7.5 8h5M7.5 11h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </Ico>
  ),
  taller: (p) => (
    <Ico className={p.className}>
      <circle cx="10" cy="10" r="2.25" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M10 3.5v1.25M10 15.25V16.5M16.5 10h-1.25M4.75 10H3.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </Ico>
  ),
  movil: (p) => (
    <Ico className={p.className}>
      <rect x="6" y="3" width="8" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="10" cy="14.5" r="0.75" fill="currentColor" />
    </Ico>
  ),
};

export function CommandModuleIcon({ module, className }: { module: NavModuleId; className?: string }) {
  const Icon = MODULE_ICONS[module];
  return <Icon className={className} />;
}

export function CommandMoreIcon({ view, className }: { view: AppView; className?: string }) {
  const Icon = MORE_ICONS[view];
  if (!Icon) {
    return (
      <Ico className={className}>
        <circle cx="10" cy="10" r="2" fill="currentColor" />
      </Ico>
    );
  }
  return <Icon className={className} />;
}
