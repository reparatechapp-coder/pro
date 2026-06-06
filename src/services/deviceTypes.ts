import type { ProductKind } from '../data/catalog';

export interface DeviceCategory {
  id: string;
  label: string;
  icon: string;
  /** true para las categorías base (no se pueden borrar) */
  builtin?: boolean;
}

const KEY = 'reparatech-device-categories';

export const BASE_CATEGORIES: DeviceCategory[] = [
  { id: 'celular', label: 'Celular', icon: '📱', builtin: true },
  { id: 'tablet', label: 'Tablet', icon: '📲', builtin: true },
  { id: 'pc', label: 'Computador', icon: '💻', builtin: true },
  { id: 'otros', label: 'Otro equipo', icon: '🎧', builtin: true },
];

export function loadCategories(): DeviceCategory[] {
  try {
    const raw = localStorage.getItem(KEY);
    const custom = raw ? (JSON.parse(raw) as DeviceCategory[]) : [];
    // Las base primero, luego personalizadas; 'otros' al final.
    const order = ['celular', 'tablet', 'pc'];
    const base = order
      .map((id) => BASE_CATEGORIES.find((c) => c.id === id)!)
      .concat(custom)
      .concat(BASE_CATEGORIES.find((c) => c.id === 'otros')!);
    return base;
  } catch {
    return BASE_CATEGORIES;
  }
}

export function addCategory(label: string, icon = '🔧'): DeviceCategory {
  const id = `cat-${label.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
  const cat: DeviceCategory = { id, label: label.trim(), icon };
  const raw = localStorage.getItem(KEY);
  const custom = raw ? (JSON.parse(raw) as DeviceCategory[]) : [];
  custom.push(cat);
  localStorage.setItem(KEY, JSON.stringify(custom));
  return cat;
}

export function removeCategory(id: string): void {
  const raw = localStorage.getItem(KEY);
  const custom = raw ? (JSON.parse(raw) as DeviceCategory[]) : [];
  localStorage.setItem(KEY, JSON.stringify(custom.filter((c) => c.id !== id)));
}

/**
 * Infiere el tipo de producto (para marcas y fallas) de una categoría.
 * Las base mapean directo; las personalizadas se deducen por su nombre.
 */
/** Celulares y algunas tablets tienen IMEI; PC, consolas, cámaras, etc. no. */
export function deviceShowsImeiField(deviceTypeId: string): boolean {
  return deviceTypeId === 'celular' || deviceTypeId === 'tablet';
}

/** IMEI recomendado solo en celulares (tablets: opcional). */
export function deviceImeiIsPrimary(deviceTypeId: string): boolean {
  return deviceTypeId === 'celular';
}

export function categoryKind(id: string): ProductKind {
  if (id === 'celular' || id === 'tablet') return 'phone';
  if (id === 'pc') return 'pc';
  if (id === 'otros') return 'generic';
  const label = (loadCategories().find((c) => c.id === id)?.label ?? id).toLowerCase();
  if (/c[áa]mar|foto|gopro|dron|drone/.test(label)) return 'camera';
  if (/tele|tv|pantall|monitor|proyect/.test(label)) return 'tv';
  if (/consol|game|juego|play\s?station|playstation|xbox|nintendo|switch/.test(label)) return 'console';
  if (/audio|parlant|sonido|altavoz|bocina|baffle|teatro/.test(label)) return 'audio';
  if (/port[áa]til|laptop|computad|\bpc\b|notebook|torre/.test(label)) return 'pc';
  return 'generic';
}
