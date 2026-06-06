import type { PhotoType } from '../types/database';
import { mergeLocalStorageJson, StorageQuotaError } from './safeStorage';
import type {
  OrderPhotoRecord,
  ReceptionChecklist,
  ReceptionChecklistInput,
  SignatureRecord,
} from '../types/reception';

const DB_KEY = 'reparatech-local-db';

/** Parámetros de compresión para evidencia en modo local (APK / demo). */
export const RECEPTION_PHOTO_MAX_DIM = 960;
export const RECEPTION_PHOTO_QUALITY = 0.68;

interface ReceptionVideoClip {
  organization_id: string;
  order_id: string;
  data_url: string;
  updated_at: string;
}

interface ReceptionLocalDb {
  reception_checklists: ReceptionChecklist[];
  order_photos: OrderPhotoRecord[];
  signatures: SignatureRecord[];
  reception_video_clips?: ReceptionVideoClip[];
}

function loadExtra(): ReceptionLocalDb {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) return { reception_checklists: [], order_photos: [], signatures: [], reception_video_clips: [] };
    const parsed = JSON.parse(raw) as ReceptionLocalDb & Record<string, unknown>;
    return {
      reception_checklists: parsed.reception_checklists ?? [],
      order_photos: parsed.order_photos ?? [],
      signatures: parsed.signatures ?? [],
      reception_video_clips: parsed.reception_video_clips ?? [],
    };
  } catch {
    return { reception_checklists: [], order_photos: [], signatures: [], reception_video_clips: [] };
  }
}

function pruneHeavyMedia(keepOrderId?: string): void {
  const extra = loadExtra();
  const photos = extra.order_photos.filter((p) => !keepOrderId || p.order_id === keepOrderId);
  mergeLocalStorageJson(DB_KEY, {
    reception_video_clips: [],
    order_photos: photos,
  });
}

function saveExtra(patch: Partial<ReceptionLocalDb>, keepOrderId?: string): void {
  try {
    mergeLocalStorageJson(DB_KEY, patch as Record<string, unknown>);
  } catch (err) {
    if (!(err instanceof StorageQuotaError)) throw err;
    pruneHeavyMedia(keepOrderId);
    try {
      mergeLocalStorageJson(DB_KEY, patch as Record<string, unknown>);
    } catch {
      throw new StorageQuotaError(
        'No caben más fotos en este dispositivo. Quita el video de recepción, borra fotos opcionales o finaliza con menos evidencia.',
      );
    }
  }
}

function uuid(): string {
  return crypto.randomUUID();
}

function now(): string {
  return new Date().toISOString();
}

export const localReception = {
  getChecklist(orderId: string): ReceptionChecklist | null {
    return loadExtra().reception_checklists.find((c) => c.order_id === orderId) ?? null;
  },

  upsertChecklist(
    orgId: string,
    orderId: string,
    input: ReceptionChecklistInput,
  ): ReceptionChecklist {
    const extra = loadExtra();
    const idx = extra.reception_checklists.findIndex((c) => c.order_id === orderId);
    const t = now();
    if (idx >= 0) {
      extra.reception_checklists[idx] = {
        ...extra.reception_checklists[idx],
        ...input,
        updated_at: t,
      };
    } else {
      extra.reception_checklists.push({
        id: uuid(),
        organization_id: orgId,
        order_id: orderId,
        ...input,
        created_at: t,
        updated_at: t,
      });
    }
    saveExtra({ reception_checklists: extra.reception_checklists }, orderId);
    return extra.reception_checklists.find((c) => c.order_id === orderId)!;
  },

  listPhotos(orderId: string): OrderPhotoRecord[] {
    return loadExtra().order_photos.filter((p) => p.order_id === orderId);
  },

  upsertPhoto(
    orgId: string,
    orderId: string,
    photoType: PhotoType,
    dataUrl: string,
  ): OrderPhotoRecord {
    const extra = loadExtra();
    const idx = extra.order_photos.findIndex(
      (p) => p.order_id === orderId && p.photo_type === photoType,
    );
    const record: OrderPhotoRecord = {
      id: idx >= 0 ? extra.order_photos[idx].id : uuid(),
      organization_id: orgId,
      order_id: orderId,
      photo_type: photoType,
      storage_path: `local/${orderId}/${photoType}.jpg`,
      data_url: dataUrl,
      created_at: idx >= 0 ? extra.order_photos[idx].created_at : now(),
    };
    if (idx >= 0) extra.order_photos[idx] = record;
    else extra.order_photos.push(record);
    saveExtra({ order_photos: extra.order_photos }, orderId);
    return record;
  },

  getSignature(orderId: string): SignatureRecord | null {
    return loadExtra().signatures.find((s) => s.order_id === orderId) ?? null;
  },

  upsertSignature(
    orgId: string,
    orderId: string,
    dataUrl: string,
    signerName: string,
  ): SignatureRecord {
    const extra = loadExtra();
    const idx = extra.signatures.findIndex((s) => s.order_id === orderId);
    const record: SignatureRecord = {
      id: idx >= 0 ? extra.signatures[idx].id : uuid(),
      organization_id: orgId,
      order_id: orderId,
      storage_path: `local/${orderId}/signature.png`,
      data_url: dataUrl,
      signed_at: now(),
      signer_name: signerName,
    };
    if (idx >= 0) extra.signatures[idx] = record;
    else extra.signatures.push(record);
    saveExtra({ signatures: extra.signatures }, orderId);
    return record;
  },

  getVideoClip(orderId: string): string | null {
    const row = loadExtra().reception_video_clips?.find((v) => v.order_id === orderId);
    return row?.data_url ?? null;
  },

  upsertVideoClip(orgId: string, orderId: string, dataUrl: string): void {
    const extra = loadExtra();
    const clips = extra.reception_video_clips ?? [];
    const idx = clips.findIndex((v) => v.order_id === orderId);
    const record: ReceptionVideoClip = {
      organization_id: orgId,
      order_id: orderId,
      data_url: dataUrl,
      updated_at: now(),
    };
    if (idx >= 0) clips[idx] = record;
    else clips.push(record);
    saveExtra({ reception_video_clips: clips }, orderId);
  },

  removeVideoClip(orderId: string): void {
    const extra = loadExtra();
    saveExtra(
      {
        reception_video_clips: (extra.reception_video_clips ?? []).filter((v) => v.order_id !== orderId),
      },
      orderId,
    );
  },

  purgeOrder(orderId: string): void {
    const extra = loadExtra();
    saveExtra(
      {
      reception_checklists: extra.reception_checklists.filter((c) => c.order_id !== orderId),
      order_photos: extra.order_photos.filter((p) => p.order_id !== orderId),
      signatures: extra.signatures.filter((s) => s.order_id !== orderId),
      reception_video_clips: (extra.reception_video_clips ?? []).filter((v) => v.order_id !== orderId),
      },
      orderId,
    );
  },
};
