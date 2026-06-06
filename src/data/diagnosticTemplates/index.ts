import type { BusinessProfile } from '../../profiles/types';
import { activeVariant } from '../../profiles/catalog';
import { DISABLED_DIAGNOSTIC_PACK, type DiagnosticTemplatePack } from './types';
import { ELECTRONICS_DIAGNOSTIC_PACK, normalizeSymptomId as normalizeElectronicsSymptomId } from './electronicos';
import { ELECTRO_DIAGNOSTIC_PACK, normalizeElectroSymptomId } from './electro';
import { CARRO_DIAGNOSTIC_PACK, normalizeCarSymptomId } from './carro';
import { MOTO_DIAGNOSTIC_PACK, normalizeMotoSymptomId } from './moto';
import { BICI_DIAGNOSTIC_PACK, normalizeBiciSymptomId } from './bici';

export type { DiagnosticTemplatePack, DiagnosticTemplate, DiagnosisConfidence, DiagnosticWizardCopy } from './types';
export { templateForSymptom, buildFindingLabels, DISABLED_DIAGNOSTIC_PACK } from './types';
export { ELECTRO_DIAGNOSTIC_PACK, normalizeElectroSymptomId } from './electro';
export { BICI_DIAGNOSTIC_PACK, normalizeBiciSymptomId, biciSafetyComplete, biciSafetyPending } from './bici';
export { CARRO_DIAGNOSTIC_PACK, normalizeCarSymptomId, suggestCarMode } from './carro';
export { MOTO_DIAGNOSTIC_PACK, normalizeMotoSymptomId, suggestMotoMode } from './moto';

/** Normaliza IDs de síntoma legacy según perfil de la orden. */
export function normalizeSymptomIdForProfile(
  profileId: string | undefined,
  id: string | null | undefined,
): string | null {
  if (!id) return null;
  if (profileId === 'electronicos') return normalizeElectronicsSymptomId(id);
  if (profileId === 'electrodomesticos') return normalizeElectroSymptomId(id);
  if (profileId === 'taller-vehiculos' && (id.startsWith('bici_') || FAULT_BICI.has(id))) {
    return normalizeBiciSymptomId(id);
  }
  if (profileId === 'taller-vehiculos' && (id.startsWith('car_') || FAULT_CAR.has(id))) {
    return normalizeCarSymptomId(id);
  }
  if (profileId === 'taller-vehiculos' && (id.startsWith('moto_') || FAULT_MOTO.has(id))) {
    return normalizeMotoSymptomId(id);
  }
  return id;
}

const FAULT_BICI = new Set(['frenos', 'cambios', 'pinchazo', 'cadena', 'ruedas', 'suspension', 'electrico', 'general']);
const FAULT_CAR = new Set([
  'no-arranca',
  'frenos',
  'aceite',
  'ruido-motor',
  'sobrecalienta',
  'electrico',
  'suspension',
  'caja',
  'ac',
  'direccion',
  'potencia',
]);
const FAULT_MOTO = new Set([
  'no-arranca',
  'frenos',
  'cadena',
  'mantenimiento',
  'carburador',
  'electrico',
  'suspension',
  'embrague',
  'escape',
  'llanta',
  'potencia',
]);

/**
 * Resuelve el pack de diagnóstico guiado para el perfil / variante activa.
 * Verticales sin discovery devuelven `enabled: false` (grid clásico).
 */
export function loadDiagnosticPack(
  profile: BusinessProfile,
  categoryId?: string,
): DiagnosticTemplatePack {
  if (profile.id === 'electronicos') {
    return ELECTRONICS_DIAGNOSTIC_PACK;
  }

  if (profile.id === 'electrodomesticos') {
    return ELECTRO_DIAGNOSTIC_PACK;
  }

  if (profile.id === 'taller-vehiculos') {
    const variant = categoryId
      ? activeVariant(profile, categoryId)
      : profile.variants?.[0] ?? null;
    switch (variant?.id) {
      case 'carro':
        return CARRO_DIAGNOSTIC_PACK;
      case 'moto':
        return MOTO_DIAGNOSTIC_PACK;
      case 'bici':
        return BICI_DIAGNOSTIC_PACK;
      default:
        return { ...DISABLED_DIAGNOSTIC_PACK, verticalId: variant?.id ?? 'vehiculos' };
    }
  }

  return DISABLED_DIAGNOSTIC_PACK;
}
