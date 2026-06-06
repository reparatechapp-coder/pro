import type { BusinessProfile, ProfileInventory } from './types';

const ELECTRONICS: ProfileInventory = {
  moduleTitle: 'Inventario de repuestos',
  partSingular: 'Repuesto',
  partPlural: 'Repuestos',
  skuLabel: 'SKU / código',
  pendingTitle: 'Repuestos pendientes por orden',
  enableStock: true,
  sectionSingular: 'Sección',
  sectionPlural: 'Secciones',
  uncategorizedLabel: 'Sin sección',
  searchPlaceholder: 'Buscar por código, nombre o ubicación…',
};

const VEHICLE: ProfileInventory = {
  moduleTitle: 'Inventario de refacciones',
  partSingular: 'Refacción',
  partPlural: 'Refacciones',
  skuLabel: 'Código refacción',
  pendingTitle: 'Refacciones pendientes por orden',
  enableStock: true,
  sectionSingular: 'Categoría',
  sectionPlural: 'Categorías',
  uncategorizedLabel: 'Sin categoría',
  searchPlaceholder: 'Buscar refacción, código o estante…',
};

const APPLIANCE: ProfileInventory = {
  moduleTitle: 'Inventario de piezas',
  partSingular: 'Pieza',
  partPlural: 'Piezas',
  skuLabel: 'Código pieza',
  pendingTitle: 'Piezas pendientes por orden',
  enableStock: true,
  sectionSingular: 'Familia',
  sectionPlural: 'Familias',
  uncategorizedLabel: 'Sin familia',
  searchPlaceholder: 'Buscar pieza o código…',
};

const WARRANTY: ProfileInventory = {
  moduleTitle: 'Insumos del caso',
  partSingular: 'Insumo',
  partPlural: 'Insumos',
  skuLabel: 'Referencia',
  pendingTitle: 'Pendientes del caso',
  enableStock: false,
  sectionSingular: 'Tipo',
  sectionPlural: 'Tipos',
  uncategorizedLabel: 'Sin tipo',
  searchPlaceholder: 'Buscar insumo o referencia…',
};

const BY_PROFILE: Record<string, ProfileInventory> = {
  electronicos: ELECTRONICS,
  'taller-vehiculos': VEHICLE,
  electrodomesticos: APPLIANCE,
  garantias: WARRANTY,
};

const GENERIC: ProfileInventory = ELECTRONICS;

export function profileInventory(profile: BusinessProfile): ProfileInventory {
  return { ...(BY_PROFILE[profile.id] ?? GENERIC), ...profile.inventory };
}
