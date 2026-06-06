import type { AppView } from '../types/order';
import type { UserRole } from '../types/database';
import { canAccessView, canAccessMoreNavSection } from './permissions';

export type NavModuleId =
  | 'recepcion'
  | 'centro-tecnico'
  | 'clientes'
  | 'inventario'
  | 'finanzas';

export type NavGroup = 'operacion' | 'gestion';

export interface NavModule {
  id: NavModuleId;
  label: string;
  group: NavGroup;
  defaultView: AppView;
  views: AppView[];
}

export const NAV_GROUP_LABELS: Record<NavGroup, string> = {
  operacion: 'Operación',
  gestion: 'Gestión',
};

export const NAV_MODULES: NavModule[] = [
  {
    id: 'recepcion',
    label: 'Recepción',
    group: 'operacion',
    defaultView: 'tablero',
    views: ['tablero', 'orden'],
  },
  {
    id: 'centro-tecnico',
    label: 'Centro Técnico',
    group: 'operacion',
    defaultView: 'ordenes',
    views: ['ordenes', 'activos'],
  },
  {
    id: 'clientes',
    label: 'Clientes',
    group: 'gestion',
    defaultView: 'clientes',
    views: ['clientes'],
  },
  {
    id: 'inventario',
    label: 'Inventario',
    group: 'gestion',
    defaultView: 'inventario',
    views: ['inventario'],
  },
  {
    id: 'finanzas',
    label: 'Finanzas',
    group: 'gestion',
    defaultView: 'contabilidad',
    views: ['contabilidad'],
  },
];

export const MORE_NAV_ITEMS: { view: AppView; label: string }[] = [
  { view: 'piloto', label: 'Métricas' },
  { view: 'dashboard', label: 'Taller' },
  { view: 'plantillas', label: 'Plantillas' },
  { view: 'taller', label: 'Configuración' },
  { view: 'movil', label: 'Móvil' },
];

export function moduleForView(view: AppView): NavModuleId | null {
  for (const mod of NAV_MODULES) {
    if (mod.views.includes(view)) return mod.id;
  }
  return null;
}

export function isMoreView(view: AppView): boolean {
  return MORE_NAV_ITEMS.some((item) => item.view === view);
}

export function modulesForRole(role: UserRole | undefined): NavModule[] {
  return NAV_MODULES.filter((mod) =>
    mod.views.some((v) => canAccessView(role, v)),
  );
}

export function moreItemsForRole(role: UserRole | undefined) {
  if (!canAccessMoreNavSection(role)) return [];
  return MORE_NAV_ITEMS.filter((item) => canAccessView(role, item.view));
}
