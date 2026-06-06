import { compressImage } from '../lib/image';
import {
  localReception,
  RECEPTION_PHOTO_MAX_DIM,
  RECEPTION_PHOTO_QUALITY,
} from '../lib/localReception';
import { isFirestoreActive } from '../lib/firebase';
import { fbGet, fbListWhere, fbSet } from '../lib/firestore';
import type { PhotoType } from '../types/database';
import type {
  OrderPhotoRecord,
  ReceptionChecklist,
  ReceptionChecklistInput,
  ReceptionDraft,
  SignatureRecord,
} from '../types/reception';
import { logOrderEvent } from './audit';
import { getRepairOrder, markReceptionCompleted, saveReceptionVideoUrl } from './orders';
import { isChecklistComplete } from '../lib/receptionValidation';

const CHECKLISTS = 'reception_checklists';
const PHOTOS = 'order_photos';
const SIGNATURES = 'signatures';

const emptyChecklist = (): ReceptionChecklistInput => ({
  screen_condition: null,
  frame_condition: null,
  back_condition: null,
  buttons_ok: true,
  cameras_ok: true,
  speaker_ok: true,
  microphone_ok: true,
  face_id_ok: true,
  fingerprint_ok: true,
  notes: '',
});

export function createEmptyReceptionDraft(): ReceptionDraft {
  return {
    checklist: emptyChecklist(),
    photos: {},
    signatureDataUrl: null,
    signerName: '',
    videoUrl: null,
    videoClipDataUrl: null,
  };
}

export async function loadReceptionDraft(
  orderId: string,
  defaultSigner = '',
): Promise<ReceptionDraft> {
  const draft = createEmptyReceptionDraft();
  draft.signerName = defaultSigner;

  const ro = await getRepairOrder(orderId);
  if (ro?.reception_video_url) draft.videoUrl = ro.reception_video_url;

  if (isFirestoreActive()) {
    const cl = await fbGet<ReceptionChecklist>(CHECKLISTS, orderId);
    if (cl) {
      draft.checklist = {
        screen_condition: cl.screen_condition,
        frame_condition: cl.frame_condition,
        back_condition: cl.back_condition,
        buttons_ok: cl.buttons_ok,
        cameras_ok: cl.cameras_ok,
        speaker_ok: cl.speaker_ok,
        microphone_ok: cl.microphone_ok,
        face_id_ok: cl.face_id_ok,
        fingerprint_ok: cl.fingerprint_ok,
        notes: cl.notes ?? '',
      };
    }

    const orgId = ro?.organization_id;
    const photos = orgId
      ? await fbListWhere<OrderPhotoRecord>(PHOTOS, [
          ['organization_id', '==', orgId],
          ['order_id', '==', orderId],
        ])
      : [];
    for (const p of photos) {
      draft.photos[p.photo_type as PhotoType] = {
        ...p,
        data_url: p.data_url ?? p.storage_path,
      };
    }

    const sig = await fbGet<SignatureRecord & { data_url?: string }>(SIGNATURES, orderId);
    if (sig) {
      draft.signerName = sig.signer_name ?? defaultSigner;
      draft.signatureDataUrl = sig.data_url ?? sig.storage_path ?? null;
    }
    return draft;
  }

  const cl = localReception.getChecklist(orderId);
  if (cl) {
    draft.checklist = {
      screen_condition: cl.screen_condition,
      frame_condition: cl.frame_condition,
      back_condition: cl.back_condition,
      buttons_ok: cl.buttons_ok,
      cameras_ok: cl.cameras_ok,
      speaker_ok: cl.speaker_ok,
      microphone_ok: cl.microphone_ok,
      face_id_ok: cl.face_id_ok,
      fingerprint_ok: cl.fingerprint_ok,
      notes: cl.notes,
    };
  }
  for (const p of localReception.listPhotos(orderId)) {
    draft.photos[p.photo_type] = p;
  }
  const sig = localReception.getSignature(orderId);
  if (sig) {
    draft.signatureDataUrl = sig.data_url ?? null;
    draft.signerName = sig.signer_name || defaultSigner;
  }
  const clip = localReception.getVideoClip(orderId);
  if (clip) draft.videoClipDataUrl = clip;
  return draft;
}

async function logFinalize(
  orgId: string,
  orderId: string,
  userId: string | null,
  draft: ReceptionDraft,
): Promise<void> {
  await markReceptionCompleted(orderId);
  if (isChecklistComplete(draft.checklist)) {
    await logOrderEvent({ organizationId: orgId, orderId, userId, eventType: 'CHECKLIST_COMPLETED' });
  }
  await logOrderEvent({
    organizationId: orgId,
    orderId,
    userId,
    eventType: 'SIGNATURE_CAPTURED',
    description: draft.signerName,
  });
  await logOrderEvent({
    organizationId: orgId,
    orderId,
    userId,
    eventType: 'RECEPTION_COMPLETED',
    metadata: { photos: Object.keys(draft.photos).length },
  });
}

export async function saveReceptionDraft(
  orgId: string,
  orderId: string,
  userId: string | null,
  draft: ReceptionDraft,
  finalize: boolean,
): Promise<void> {
  if (isFirestoreActive()) {
    await fbSet(CHECKLISTS, orderId, {
      organization_id: orgId,
      order_id: orderId,
      ...draft.checklist,
    });

    for (const [type, photo] of Object.entries(draft.photos)) {
      const dataUrl = photo?.data_url ?? photo?.storage_path;
      if (!dataUrl) continue;
      await fbSet(PHOTOS, `${orderId}_${type}`, {
        organization_id: orgId,
        order_id: orderId,
        photo_type: type,
        storage_path: dataUrl,
        data_url: dataUrl,
        created_at: new Date().toISOString(),
      });
    }

    if (draft.signatureDataUrl) {
      await fbSet(SIGNATURES, orderId, {
        organization_id: orgId,
        order_id: orderId,
        storage_path: draft.signatureDataUrl,
        data_url: draft.signatureDataUrl,
        signer_name: draft.signerName,
        created_at: new Date().toISOString(),
      });
    }

    await saveReceptionVideoUrl(orderId, draft.videoUrl);

    if (finalize) await logFinalize(orgId, orderId, userId, draft);
    return;
  }

  localReception.upsertChecklist(orgId, orderId, draft.checklist);
  for (const [type, photo] of Object.entries(draft.photos)) {
    if (photo?.data_url) {
      const dataUrl = await compressImage(
        photo.data_url,
        RECEPTION_PHOTO_MAX_DIM,
        RECEPTION_PHOTO_QUALITY,
      );
      localReception.upsertPhoto(orgId, orderId, type as PhotoType, dataUrl);
    }
  }
  if (draft.signatureDataUrl) {
    const sigUrl = await compressImage(draft.signatureDataUrl, 640, 0.82);
    localReception.upsertSignature(orgId, orderId, sigUrl, draft.signerName);
  }
  await saveReceptionVideoUrl(orderId, draft.videoUrl);
  if (draft.videoClipDataUrl) {
    localReception.upsertVideoClip(orgId, orderId, draft.videoClipDataUrl);
  } else {
    localReception.removeVideoClip(orderId);
  }
  if (finalize) await logFinalize(orgId, orderId, userId, draft);
}

export type { ReceptionChecklist, OrderPhotoRecord, SignatureRecord };
