import type { ReactElement, ReactNode } from 'react';
import type { AppView } from '../../types/order';

interface IconProps {
  className?: string;
}

function Ico({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <svg className={className ?? 'hdr-nav-btn__ico'} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      {children}
    </svg>
  );
}

const ICONS: Partial<Record<AppView, (p: IconProps) => ReactElement>> = {
  tablero: (p) => (
    <Ico className={p.className}>
      <rect x="3" y="3" width="6.5" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
      <rect x="10.5" y="3" width="6.5" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
      <rect x="3" y="10.5" width="6.5" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
      <rect x="10.5" y="10.5" width="6.5" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
    </Ico>
  ),
  dashboard: (p) => (
    <Ico className={p.className}>
      <path d="M4 16V9.5M10 16V4M16 16v-6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    </Ico>
  ),
  clientes: (p) => (
    <Ico className={p.className}>
      <circle cx="7" cy="7.5" r="2.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3.5 16c0-2.5 1.8-4 3.5-4s3.5 1.5 3.5 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M13 8.5h4M13 12h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </Ico>
  ),
  activos: (p) => (
    <Ico className={p.className}>
      <rect x="4" y="5" width="12" height="10" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 5V4a2 2 0 0 1 4 0v1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </Ico>
  ),
  contabilidad: (p) => (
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
  inventario: (p) => (
    <Ico className={p.className}>
      <path d="M4 7.5 10 4l6 3.5v7L10 18l-6-3.5v-7Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M10 11v7" stroke="currentColor" strokeWidth="1.5" />
    </Ico>
  ),
  ordenes: (p) => (
    <Ico className={p.className}>
      <path d="M6 4h8a1.5 1.5 0 0 1 1.5 1.5v11a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 6 4Z" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7.5 8h5M7.5 11h5M7.5 14h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </Ico>
  ),
  piloto: (p) => (
    <Ico className={p.className}>
      <path d="M4 14 8 6l4 4 4-6" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 16h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </Ico>
  ),
  movil: (p) => (
    <Ico className={p.className}>
      <rect x="6" y="3" width="8" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="10" cy="14.5" r="0.75" fill="currentColor" />
    </Ico>
  ),
  taller: (p) => (
    <Ico className={p.className}>
      <path
        d="M13.25 4.75a2.75 2.75 0 0 0-3.65 3.65L5.25 12.75l2 2 4.35-4.35a2.75 2.75 0 0 0 3.65-3.65l-1.35 1.35-2-2 1.35-1.35Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </Ico>
  ),
  plantillas: (p) => (
    <Ico className={p.className}>
      <path d="M6 4h8v12H6a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 6 4Z" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7.5 8h5M7.5 11h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </Ico>
  ),
};

export function NavViewIcon({ view, className }: { view: AppView; className?: string }) {
  const Icon = ICONS[view];
  if (!Icon) {
    return (
      <Ico className={className}>
        <circle cx="10" cy="10" r="2" fill="currentColor" />
      </Ico>
    );
  }
  return <Icon className={className} />;
}
