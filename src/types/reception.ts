import type { PhotoType } from './database';

export type ScreenCondition = 'perfecta' | 'rayada' | 'rota';
export type FrameCondition = 'perfecto' | 'golpeado' | 'roto';
export type BackCondition = 'perfecta' | 'rayada' | 'rota';

export type ReceptionSemaphore = 'green' | 'yellow' | 'red';

/**
 * El checklist se guarda en una estructura fija (3 condiciones + 6 chequeos),
 * pero las ETIQUETAS y OPCIONES de cada slot las define el perfil de negocio.
 * Por eso los campos de condición son `string` libres (no solo de celular).
 */
export interface ReceptionChecklistInput {
  screen_condition: string | null;
  frame_condition: string | null;
  back_condition: string | null;
  buttons_ok: boolean;
  cameras_ok: boolean;
  speaker_ok: boolean;
  microphone_ok: boolean;
  face_id_ok: boolean;
  fingerprint_ok: boolean;
  notes: string;
}

/** Slots de condición (radio) en orden — el perfil decide su etiqueta/opciones. */
export const CONDITION_SLOTS = [
  'screen_condition',
  'frame_condition',
  'back_condition',
] as const satisfies readonly (keyof ReceptionChecklistInput)[];

/** Slots de chequeo (sí/no) en orden — el perfil decide su etiqueta. */
export const CHECK_SLOTS = [
  'buttons_ok',
  'cameras_ok',
  'microphone_ok',
  'speaker_ok',
  'face_id_ok',
  'fingerprint_ok',
] as const satisfies readonly (keyof ReceptionChecklistInput)[];

export type ConditionSlot = (typeof CONDITION_SLOTS)[number];
export type CheckSlot = (typeof CHECK_SLOTS)[number];

export interface ReceptionChecklist extends ReceptionChecklistInput {
  id: string;
  organization_id: string;
  order_id: string;
  created_at: string;
  updated_at: string;
}

export interface OrderPhotoRecord {
  id: string;
  organization_id: string;
  order_id: string;
  photo_type: PhotoType;
  storage_path: string;
  /** Solo modo local — data URL */
  data_url?: string;
  created_at: string;
}

export interface SignatureRecord {
  id: string;
  organization_id: string;
  order_id: string;
  storage_path: string;
  data_url?: string;
  signed_at: string;
  signer_name: string;
}

export const REQUIRED_PHOTOS: PhotoType[] = ['front', 'back', 'left', 'right'];
export const OPTIONAL_PHOTOS: PhotoType[] = ['damage', 'accessory', 'imei'];

export const PHOTO_LABELS: Record<PhotoType, string> = {
  front: 'Frente',
  back: 'Atrás',
  left: 'Lateral izq.',
  right: 'Lateral der.',
  damage: 'Daño / detalle',
  accessory: 'Accesorios',
  imei: 'Pantalla IMEI',
};

/** Ayuda contextual de cada foto (por qué se pide) */
export const PHOTO_HINTS: Partial<Record<PhotoType, string>> = {
  front: 'Estado de la pantalla encendida o apagada.',
  back: 'Tapa trasera, cámaras y golpes visibles.',
  left: 'Botones y marco del costado izquierdo.',
  right: 'Botones y marco del costado derecho.',
  damage: 'Acerca la cámara a un golpe, fisura o rayón que el cliente debe reconocer.',
  accessory: 'Cargador, funda, caja o lo que entregue el cliente.',
  imei: 'Marca *#06# y fotografía el IMEI/serie en pantalla. Prueba qué equipo exacto entró al taller.',
};

export interface ReceptionDraft {
  checklist: ReceptionChecklistInput;
  photos: Partial<Record<PhotoType, OrderPhotoRecord>>;
  signatureDataUrl: string | null;
  signerName: string;
  /** Enlace público (Drive, YouTube, WhatsApp…). */
  videoUrl: string | null;
  /** Clip corto en modo local (data URL, no Firestore). */
  videoClipDataUrl: string | null;
}

export interface ReceptionValidationResult {
  ok: boolean;
  missing: string[];
  semaphore: ReceptionSemaphore;
}
