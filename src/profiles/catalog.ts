/**
 * Resolver de catálogo consciente del perfil (y de su variante activa).
 *
 * - `catalogMode: 'electronics'` → catálogo rico de electrónica (data/catalog.ts).
 * - El resto → marcas / fallas / campos del perfil.
 * - Si el perfil tiene `variants` (ej. Carro / Moto / Bici), el catálogo se
 *   toma de la VARIANTE a la que pertenece la categoría seleccionada.
 */
import type { BrandOption } from '../types/order';
import {
  brandsForKind,
  faultsForKind,
  modelsForBrand,
  type CommonFault,
} from '../data/catalog';
import { REPAIR_TEMPLATES } from '../data/catalog';
import type { ReceptionSpec } from '../lib/receptionValidation';
import { categoryKind, deviceShowsImeiField } from '../services/deviceTypes';
import type { PhotoType } from '../types/database';
import type { RepairTemplate } from '../types/order';
import { profileFinance } from './finance';
import { profileInventory } from './inventory';
import type {
  BusinessProfile,
  ProfileChecklist,
  ProfileComponent,
  ProfileField,
  ProfileFinance,
  ProfileInventory,
  ProfilePhoto,
  ProfileServiceTemplate,
  ProfileVariant,
} from './types';

export { profileFinance, profileInventory };
export type { ProfileFinance, ProfileInventory };

export function isElectronicsCatalog(profile: BusinessProfile): boolean {
  return profile.catalogMode === 'electronics';
}

export function showsElectronicsFields(profile: BusinessProfile): boolean {
  return isElectronicsCatalog(profile);
}

export function hasVariants(profile: BusinessProfile): boolean {
  return Array.isArray(profile.variants) && profile.variants.length > 0;
}

/** Variante a la que pertenece la categoría dada (o la primera por defecto). */
export function activeVariant(
  profile: BusinessProfile,
  categoryId: string,
): ProfileVariant | null {
  if (!hasVariants(profile)) return null;
  const variants = profile.variants!;
  return variants.find((v) => v.categories.includes(categoryId)) ?? variants[0];
}

/** Categorías (subtipos) a mostrar para la categoría/variante activa. */
export function profileCategories(profile: BusinessProfile, categoryId?: string): string[] {
  const v = categoryId != null ? activeVariant(profile, categoryId) : null;
  if (v) return v.categories;
  return profile.categories ?? [];
}

/** Marcas a mostrar como chips. */
export function profileBrands(profile: BusinessProfile, categoryId: string): BrandOption[] {
  if (isElectronicsCatalog(profile)) {
    return brandsForKind(categoryKind(categoryId));
  }
  const v = activeVariant(profile, categoryId);
  const src = v?.brands ?? profile.brands ?? [];
  return src.map((b) => ({ id: b.id, label: b.label, emoji: b.emoji ?? '🔧' }));
}

/** Modelos sugeridos para una marca (vacío = texto libre). */
export function profileModels(profile: BusinessProfile, brandId: string): string[] {
  if (!brandId) return [];
  if (isElectronicsCatalog(profile)) {
    return modelsForBrand(brandId);
  }
  return profile.models?.[brandId] ?? [];
}

/** Fallas frecuentes (chips de un clic). */
export function profileFaults(profile: BusinessProfile, categoryId: string): CommonFault[] {
  if (isElectronicsCatalog(profile)) {
    return faultsForKind(categoryKind(categoryId));
  }
  const v = activeVariant(profile, categoryId);
  const src = v?.faults ?? profile.faults ?? [];
  return src.map((f) => ({
    id: f.id,
    label: f.label,
    declaredFault: f.declaredFault,
    repairWork: f.repairWork,
  }));
}

/** Campos propios a renderizar en la ficha (placa, kilometraje, talla…). */
export function profileExtraFields(profile: BusinessProfile, categoryId: string): ProfileField[] {
  const v = activeVariant(profile, categoryId);
  if (v?.fields) return v.fields;
  return profile.fields;
}

/** Componentes de diagnóstico para la categoría/variante activa. */
export function profileComponents(profile: BusinessProfile, categoryId: string): ProfileComponent[] {
  const v = activeVariant(profile, categoryId);
  if (v?.components) return v.components;
  return profile.components;
}

const toTemplate = (t: ProfileServiceTemplate): RepairTemplate => ({
  id: t.id,
  label: t.label,
  icon: t.icon,
  repairWork: t.repairWork,
  declaredFault: t.declaredFault,
  budget: t.budget,
});

/** Plantillas de servicio rápido para la categoría/variante activa. */
export function profileServiceTemplates(
  profile: BusinessProfile,
  categoryId: string,
): RepairTemplate[] {
  if (isElectronicsCatalog(profile)) return REPAIR_TEMPLATES;
  const v = activeVariant(profile, categoryId);
  const src = v?.serviceTemplates ?? profile.serviceTemplates ?? [];
  return src.map(toTemplate);
}

/** Checklist de recepción por defecto para electrónica. */
const ELECTRONICS_CHECKLIST: ProfileChecklist = {
  conditions: [
    { label: 'Pantalla', options: ['Perfecta', 'Rayada', 'Rota'] },
    { label: 'Marco', options: ['Perfecto', 'Golpeado', 'Roto'] },
    { label: 'Tapa', options: ['Perfecta', 'Rayada', 'Rota'] },
  ],
  checks: [
    { label: 'Botones OK' },
    { label: 'Cámaras OK' },
    { label: 'Micrófono OK' },
    { label: 'Altavoz OK' },
    { label: 'Face ID OK' },
    { label: 'Huella OK' },
  ],
};

/** Fallback genérico cuando un perfil no declara checklist. */
const GENERIC_CHECKLIST: ProfileChecklist = {
  conditions: [
    { label: 'Estado general', options: ['Bueno', 'Con detalles', 'Dañado'] },
    { label: 'Carcasa / exterior', options: ['Bueno', 'Rayones', 'Golpes'] },
    { label: 'Limpieza', options: ['Limpio', 'Sucio'] },
  ],
  checks: [{ label: 'Enciende' }, { label: 'Accesorios completos' }],
};

/** Checklist de estado físico para la categoría/variante activa. */
export function profileChecklist(profile: BusinessProfile, categoryId: string): ProfileChecklist {
  if (isElectronicsCatalog(profile)) return ELECTRONICS_CHECKLIST;
  const v = activeVariant(profile, categoryId);
  return v?.intakeChecklist ?? profile.intakeChecklist ?? GENERIC_CHECKLIST;
}

/** Set de fotos por defecto (electrónica / genérico). */
const DEFAULT_PHOTO_SET: ProfilePhoto[] = [
  { key: 'front', label: 'Frente', required: true },
  { key: 'back', label: 'Atrás', required: true },
  { key: 'left', label: 'Lateral izq.', required: true },
  { key: 'right', label: 'Lateral der.', required: true },
  { key: 'damage', label: 'Daño / detalle' },
  { key: 'accessory', label: 'Accesorios' },
];

function photoSetForProfile(profile: BusinessProfile, categoryId?: string): ProfilePhoto[] {
  let set = profile.photoSet && profile.photoSet.length > 0 ? profile.photoSet : DEFAULT_PHOTO_SET;
  if (categoryId && isElectronicsCatalog(profile) && !deviceShowsImeiField(categoryId)) {
    set = set.filter((p) => p.key !== 'imei');
  }
  return set;
}

/** Fotos (obligatorias y opcionales) del perfil activo. */
export function profilePhotos(
  profile: BusinessProfile,
  categoryId?: string,
): { required: ProfilePhoto[]; optional: ProfilePhoto[] } {
  const set = photoSetForProfile(profile, categoryId);
  return {
    required: set.filter((p) => p.required),
    optional: set.filter((p) => !p.required),
  };
}

/** Claves de fotos obligatorias del perfil (tipadas como PhotoType). */
export function requiredPhotoKeys(profile: BusinessProfile, categoryId?: string): PhotoType[] {
  return profilePhotos(profile, categoryId).required.map((p) => p.key as PhotoType);
}

/** Spec de recepción (fotos obligatorias + nº de condiciones) del perfil activo. */
export function receptionSpec(
  profile: BusinessProfile,
  categoryId: string,
): ReceptionSpec {
  const required = profilePhotos(profile, categoryId).required.map((p) => ({
    key: p.key as PhotoType,
    label: p.label,
  }));
  const conditionCount = Math.min(3, profileChecklist(profile, categoryId).conditions.length);
  return { requiredPhotos: required, conditionCount };
}
