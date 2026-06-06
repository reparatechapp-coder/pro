import type { UserRole } from '../types/database';
import type { AppView } from '../types/order';

/** Roles históricos en Firestore → rol efectivo. */
export type LegacyUserRole = 'reception' | 'tech' | 'viewer';

export const ROLE_LIMITS: Record<UserRole, number> = {
  owner: 1,
  admin: 1,
  worker: 3,
};

const ALL_VIEWS: AppView[] = [
  'tablero',
  'dashboard',
  'clientes',
  'activos',
  'contabilidad',
  'inventario',
  'ordenes',
  'piloto',
  'movil',
  'taller',
  'orden',
  'plantillas',
];

/** F30 — permisos por rol (Dueño / Administrador / Trabajador). */
const VIEW_ROLES: Record<AppView, UserRole[]> = {
  orden: ['owner', 'admin', 'worker'],
  tablero: ['owner', 'admin', 'worker'],
  ordenes: ['owner', 'admin', 'worker'],
  activos: ['owner', 'admin', 'worker'],
  clientes: ['owner', 'admin', 'worker'],
  inventario: ['owner', 'admin', 'worker'],
  contabilidad: ['owner', 'admin', 'worker'],
  dashboard: ['owner', 'admin'],
  piloto: ['owner', 'admin'],
  movil: ['owner', 'admin'],
  taller: ['owner', 'admin'],
  plantillas: ['owner', 'admin'],
};

export function normalizeRole(role: UserRole | LegacyUserRole | string | undefined): UserRole {
  if (role === 'owner' || role === 'admin' || role === 'worker') return role;
  if (role === 'reception' || role === 'tech' || role === 'viewer') return 'worker';
  return 'owner';
}

export function canAccessView(role: UserRole | LegacyUserRole | undefined, view: AppView): boolean {
  const r = normalizeRole(role);
  return VIEW_ROLES[view]?.includes(r) ?? false;
}

export function navViewsForRole(role: UserRole | LegacyUserRole | undefined): AppView[] {
  const r = normalizeRole(role);
  return ALL_VIEWS.filter((v) => v !== 'orden' && VIEW_ROLES[v].includes(r));
}

/** Tabs del header móvil (sin «Nueva orden», que es CTA aparte). */
export const MOBILE_NAV_LABELS: Partial<Record<AppView, string>> = {
  tablero: 'Tablero',
  ordenes: 'Centro técnico',
  dashboard: 'Panel',
  clientes: 'Clientes',
  activos: 'Activos',
  contabilidad: 'Finanzas',
  inventario: 'Inventario',
  piloto: 'Métricas',
  movil: 'Móvil',
  taller: 'Configuración',
  plantillas: 'Plantillas',
};

const MOBILE_NAV_ORDER: AppView[] = [
  'tablero',
  'ordenes',
  'clientes',
  'inventario',
  'contabilidad',
  'dashboard',
  'activos',
  'piloto',
  'movil',
  'taller',
  'plantillas',
];

export function mobileNavViewsForRole(role: UserRole | LegacyUserRole | undefined): AppView[] {
  const r = normalizeRole(role);
  return MOBILE_NAV_ORDER.filter((v) => canAccessView(r, v));
}

export function roleLabel(role: UserRole | LegacyUserRole | string | undefined): string {
  const map: Record<UserRole, string> = {
    owner: 'Dueño',
    admin: 'Administrador',
    worker: 'Trabajador',
  };
  return map[normalizeRole(role)];
}

export function roleShortLabel(role: UserRole | LegacyUserRole | string | undefined): string {
  const map: Record<UserRole, string> = {
    owner: 'Dueño',
    admin: 'Admin',
    worker: 'Trabajador',
  };
  return map[normalizeRole(role)];
}

export function canManageTeam(role: UserRole | LegacyUserRole | undefined): boolean {
  return normalizeRole(role) === 'owner';
}

/** Bloque «Más» del sidebar — solo Dueño y Administrador. */
export function canAccessMoreNavSection(role: UserRole | LegacyUserRole | undefined): boolean {
  const r = normalizeRole(role);
  return r === 'owner' || r === 'admin';
}

export function canCreateUsers(role: UserRole | LegacyUserRole | undefined): boolean {
  return normalizeRole(role) === 'owner';
}

export function isReadOnlyRole(_role: UserRole | LegacyUserRole | undefined): boolean {
  return false;
}

/** Pantalla inicial tras login según rol. */
export function defaultHomeView(role: UserRole | LegacyUserRole | undefined): AppView {
  const r = normalizeRole(role);
  if (r === 'owner' || r === 'admin') return 'tablero';
  return 'ordenes';
}

export function canAccessProductionHome(role: UserRole | LegacyUserRole | undefined): boolean {
  const r = normalizeRole(role);
  return r === 'owner' || r === 'admin';
}

export function navLabelForView(view: AppView, role: UserRole | LegacyUserRole | undefined): string {
  const r = normalizeRole(role);
  if (view === 'tablero' && (r === 'owner' || r === 'admin')) return 'Producción';
  return MOBILE_NAV_LABELS[view] ?? view;
}

export function navModuleLabel(
  moduleId: 'recepcion' | 'centro-tecnico' | 'clientes' | 'inventario' | 'finanzas',
  role: UserRole | LegacyUserRole | undefined,
): string {
  if (moduleId === 'recepcion' && canAccessProductionHome(role)) return 'Producción';
  const labels: Record<typeof moduleId, string> = {
    recepcion: 'Recepción',
    'centro-tecnico': 'Centro Técnico',
    clientes: 'Clientes',
    inventario: 'Inventario',
    finanzas: 'Finanzas',
  };
  return labels[moduleId];
}

export function inviteableRoles(): Array<Exclude<UserRole, 'owner'>> {
  return ['admin', 'worker'];
}
