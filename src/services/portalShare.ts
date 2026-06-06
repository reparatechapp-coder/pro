import { isFirestoreActive } from '../lib/firebase';
import { fbGet, fbSet, fbUpdate } from '../lib/firestore';
import { isLegacyShareToken, isValidShareTokenFormat, makeShareToken } from '../lib/shareToken';
import { applySharePatch } from '../lib/shareSync';
import { patchLocalOrder } from './orders';
import { logOrderEvent } from './audit';
import type { RepairOrder } from '../types/database';

const ORDERS = 'repair_orders';
const SHARES = 'shares';
const LOCAL_KEY = 'reparatech-local-db';

type ShareDoc = RepairOrder & {
  order_id?: string;
  share_revoked?: boolean;
  share_revoked_at?: string | null;
};

function isShareActive(doc: ShareDoc | null): doc is ShareDoc {
  return !!doc && doc.share_revoked !== true;
}

/** Busca una orden por token público (documento `shares/{token}`). */
export async function getOrderByShareToken(token: string): Promise<RepairOrder | null> {
  if (!isValidShareTokenFormat(token)) return null;

  if (isFirestoreActive()) {
    const doc = await fbGet<ShareDoc>(SHARES, token);
    return isShareActive(doc) ? doc : null;
  }

  try {
    const all = JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}') as { repair_orders?: RepairOrder[] };
    const row = (all.repair_orders ?? []).find((o) => o.share_token === token) ?? null;
    return row;
  } catch {
    return null;
  }
}

/** Crea o actualiza el snapshot público en `shares/{token}`. */
export async function upsertShareSnapshot(
  order: RepairOrder,
  token: string,
  orgId: string,
  patch: Partial<RepairOrder> = {},
): Promise<void> {
  const snapshot: ShareDoc = {
    ...order,
    ...patch,
    share_token: token,
    organization_id: orgId,
    order_id: order.id,
    share_revoked: false,
    share_revoked_at: null,
  };

  if (isFirestoreActive()) {
    await fbSet(SHARES, token, snapshot as unknown as Record<string, unknown>).catch(() => undefined);
    return;
  }

  patchLocalOrder(order.id, { share_token: token, ...patch });
}

/** Revoca un token anterior (rotación). */
async function revokeShareToken(token: string): Promise<void> {
  if (!isFirestoreActive()) return;
  const now = new Date().toISOString();
  await fbUpdate(SHARES, token, {
    share_revoked: true,
    share_revoked_at: now,
    updated_at: now,
  }).catch(() => undefined);
}

/**
 * Genera un nuevo token, revoca el anterior y publica snapshot actualizado.
 * Usar al «Regenerar enlace» o cuando un link pudo filtrarse.
 */
export async function rotateShareToken(
  order: RepairOrder,
  orgId: string,
  userId: string | null = null,
): Promise<string> {
  const oldToken = order.share_token;
  const newToken = makeShareToken(order.order_number);
  const now = new Date().toISOString();

  const orderPatch: Partial<RepairOrder> = {
    share_token: newToken,
    share_token_created_at: order.share_token_created_at ?? now,
    share_token_rotated_at: now,
  };

  if (isFirestoreActive()) {
    if (oldToken && oldToken !== newToken) {
      await revokeShareToken(oldToken);
    }
    await fbUpdate(ORDERS, order.id, { ...orderPatch, updated_at: now });
    await upsertShareSnapshot({ ...order, ...orderPatch }, newToken, orgId);
  } else {
    patchLocalOrder(order.id, orderPatch);
  }

  await logOrderEvent({
    organizationId: orgId,
    orderId: order.id,
    userId,
    eventType: 'WHATSAPP_SENT',
    description: `Enlace de portal regenerado (${shortShareLabel(newToken)})`,
  }).catch(() => undefined);

  return newToken;
}

function shortShareLabel(token: string): string {
  return token.split('-')[0] ?? token;
}

/** Primera visita y última visita al portal (telemetría B3.4). */
export async function recordPortalView(token: string): Promise<void> {
  const order = await getOrderByShareToken(token);
  if (!order) return;

  const now = new Date().toISOString();
  const patch: Partial<RepairOrder> = {
    portal_last_opened_at: now,
  };
  if (!order.portal_opened_at) {
    patch.portal_opened_at = now;
  }

  await applySharePatch(token, patch);
}

/** Marca timestamps de decisión desde el portal (aprobación / rechazo). */
export function portalDecisionTimestamps(
  decision: 'aprobado' | 'rechazado',
): Partial<RepairOrder> {
  const now = new Date().toISOString();
  if (decision === 'aprobado') {
    return { portal_approved_at: now };
  }
  return { portal_rejected_at: now };
}

/** Garantiza token + doc público sin cambiar estado de la orden. */
export async function ensureShareDocument(order: RepairOrder, orgId: string): Promise<string> {
  const now = new Date().toISOString();
  let token = order.share_token ?? null;

  if (!token || !isValidShareTokenFormat(token) || isLegacyShareToken(token)) {
    if (token && isLegacyShareToken(token)) await revokeShareToken(token);
    token = makeShareToken(order.order_number);
  }

  const orderPatch: Partial<RepairOrder> = {
    share_token: token,
    share_token_created_at: order.share_token_created_at ?? now,
  };

  if (isFirestoreActive()) {
    if (!order.share_token || order.share_token !== token) {
      await fbUpdate(ORDERS, order.id, { ...orderPatch, updated_at: now }).catch(() => undefined);
    }
    const existing = await fbGet<ShareDoc>(SHARES, token).catch(() => null);
    if (!isShareActive(existing)) {
      await upsertShareSnapshot({ ...order, ...orderPatch }, token, orgId);
    }
  } else if (!order.share_token) {
    patchLocalOrder(order.id, orderPatch);
  }

  return token;
}

/** Token para envío: reutiliza B3; reemplaza legacy automáticamente. */
export async function resolveShareTokenForSend(
  order: RepairOrder,
  draftToken: string | null,
): Promise<string> {
  const existing = draftToken ?? order.share_token ?? null;
  if (existing && !isLegacyShareToken(existing)) return existing;
  if (existing) await revokeShareToken(existing);
  return makeShareToken(order.order_number);
}
