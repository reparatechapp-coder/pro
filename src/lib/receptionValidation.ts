import type { PhotoType } from '../types/database';
import type { ReceptionChecklistInput, ReceptionDraft, ReceptionValidationResult } from '../types/reception';
import { CONDITION_SLOTS, PHOTO_LABELS, REQUIRED_PHOTOS } from '../types/reception';

/**
 * Especificación de recepción que aporta el perfil de negocio: qué fotos son
 * obligatorias y cuántas condiciones del checklist deben completarse.
 */
export interface ReceptionSpec {
  requiredPhotos: { key: PhotoType; label: string }[];
  /** cuántos slots de condición (1..3) deben estar completos */
  conditionCount: number;
}

export const DEFAULT_RECEPTION_SPEC: ReceptionSpec = {
  requiredPhotos: REQUIRED_PHOTOS.map((k) => ({ key: k, label: PHOTO_LABELS[k] })),
  conditionCount: 3,
};

export function isChecklistComplete(c: ReceptionChecklistInput, conditionCount = 3): boolean {
  const need = CONDITION_SLOTS.slice(0, Math.max(0, Math.min(3, conditionCount)));
  return need.every((slot) => Boolean(c[slot]));
}

export function countRequiredPhotos(
  photos: ReceptionDraft['photos'],
  requiredKeys: PhotoType[] = REQUIRED_PHOTOS,
): number {
  return requiredKeys.filter((t) => photos[t]).length;
}

export function getReceptionSemaphore(
  draft: ReceptionDraft,
  hasCustomer: boolean,
  hasFailure: boolean,
  spec: ReceptionSpec = DEFAULT_RECEPTION_SPEC,
): ReceptionValidationResult['semaphore'] {
  const requiredKeys = spec.requiredPhotos.map((p) => p.key);
  const photosOk = countRequiredPhotos(draft.photos, requiredKeys) >= requiredKeys.length;
  const checklistOk = isChecklistComplete(draft.checklist, spec.conditionCount);
  const hasSignature = Boolean(draft.signatureDataUrl?.trim());

  if (!hasCustomer || !hasFailure || !photosOk || !checklistOk) return 'red';
  if (!hasSignature) return 'yellow';
  return 'green';
}

export function validateReceptionFinalize(
  draft: ReceptionDraft,
  opts: { customerName: string; failure: string },
  spec: ReceptionSpec = DEFAULT_RECEPTION_SPEC,
): ReceptionValidationResult {
  const missing: string[] = [];
  if (!opts.customerName.trim()) missing.push('Cliente');
  if (!opts.failure.trim()) missing.push('Falla declarada');
  if (!isChecklistComplete(draft.checklist, spec.conditionCount)) missing.push('Checklist de estado físico');
  for (const p of spec.requiredPhotos) {
    if (!draft.photos[p.key]) missing.push(`Foto ${p.label}`);
  }
  if (!draft.signatureDataUrl?.trim()) missing.push('Firma del cliente');

  const semaphore = getReceptionSemaphore(
    draft,
    Boolean(opts.customerName.trim()),
    Boolean(opts.failure.trim()),
    spec,
  );

  return { ok: missing.length === 0, missing, semaphore };
}
