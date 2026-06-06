import { isFirestoreActive } from '../lib/firebase';
import { fbUpdate } from '../lib/firestore';
import { mergeStatusChangePatch } from '../lib/orderStageTimestamps';
import { makeShareToken, shortShareId } from '../lib/shareToken';
import { applySharePatch } from '../lib/shareSync';
import { patchLocalOrder, getRepairOrder } from './orders';
import {
  getOrderByShareToken,
  portalDecisionTimestamps,
  resolveShareTokenForSend,
  upsertShareSnapshot,
} from './portalShare';
import { scheduleB2bPortalSync } from './b2bPortalSync';
import { logOrderEvent } from './audit';
import type { RepairOrder, RepairOrderStatus } from '../types/database';
import type { BudgetItem, DiagnosisDraft } from '../types/diagnosis';
import { budgetTotals, emptyDiagnosis } from '../types/diagnosis';
import type { DiagnosisConfidence } from '../data/diagnosticTemplates/types';
import { normalizeSymptomIdForProfile } from '../data/diagnosticTemplates';
import { applyElectroDiagnosisSideEffects } from '../lib/electroVisits';
import { applyBiciDiagnosisSideEffects } from '../lib/biciTestRide';
import { applyCarroDiagnosisSideEffects } from '../lib/carRoadTest';

const ORDERS = 'repair_orders';

export { makeShareToken, shortShareId, getOrderByShareToken };
export { rotateShareToken, ensureShareDocument as ensureShare, recordPortalView } from './portalShare';

/** Lee el diagnóstico guardado en una orden (db o local). */
export function diagnosisFromOrder(ro: RepairOrder, profileId?: string): DiagnosisDraft {
  return {
    technician: ro.diagnosis_technician ?? '',
    components: Array.isArray(ro.diagnosis_components) ? ro.diagnosis_components : [],
    observations: ro.diagnosis_notes ?? '',
    photos: [],
    media: Array.isArray(ro.diagnosis_media) ? ro.diagnosis_media : [],
    videoUrl: ro.diagnosis_video_url ?? null,
    budgetItems: Array.isArray(ro.diagnosis_budget) ? ro.diagnosis_budget : [],
    shareToken: ro.share_token ?? null,
    approvalStatus: (ro.approval_status as DiagnosisDraft['approvalStatus']) ?? 'borrador',
    sentAt: ro.diagnosis_sent_at ?? null,
    decidedAt: ro.approval_decided_at ?? null,
    rejectionReason: ro.rejection_reason ?? null,
    symptomId: normalizeSymptomIdForProfile(profileId, ro.diagnosis_symptom_id),
    checksDone: Array.isArray(ro.diagnosis_checks_done) ? ro.diagnosis_checks_done : [],
    findingId: ro.diagnosis_finding_id ?? null,
    confidence: (ro.diagnosis_confidence as DiagnosisConfidence | null) ?? null,
    serviceRecommendation: (ro.diagnosis_recommendation as DiagnosisDraft['serviceRecommendation']) ?? null,
    safetyChecksDone: Array.isArray(ro.diagnosis_safety_checks) ? ro.diagnosis_safety_checks : [],
    carMode: (ro.diagnosis_car_mode as DiagnosisDraft['carMode']) ?? null,
  };
}

function diagnosisPatch(draft: DiagnosisDraft): Partial<RepairOrder> {
  const { total } = budgetTotals(draft.budgetItems);
  return {
    diagnosis_technician: draft.technician || null,
    diagnosis_components: draft.components,
    diagnosis_notes: draft.observations || null,
    diagnosis_budget: draft.budgetItems,
    diagnosis_media: draft.media,
    diagnosis_video_url: draft.videoUrl,
    diagnosis_total: total,
    estimated_cost: total || undefined,
    share_token: draft.shareToken,
    approval_status: draft.approvalStatus,
    diagnosis_sent_at: draft.sentAt,
    approval_decided_at: draft.decidedAt,
    rejection_reason: draft.rejectionReason,
    diagnosis_symptom_id: draft.symptomId,
    diagnosis_checks_done: draft.checksDone,
    diagnosis_finding_id: draft.findingId,
    diagnosis_confidence: draft.confidence,
    diagnosis_recommendation: draft.serviceRecommendation,
    diagnosis_safety_checks: draft.safetyChecksDone,
    diagnosis_car_mode: draft.carMode,
  };
}

type B2bSyncCtx = { organizationId: string; customerId: string };

async function applyPatch(
  orderId: string,
  patch: Partial<RepairOrder>,
  b2b?: B2bSyncCtx,
): Promise<void> {
  let stamped = patch;
  const current = await getRepairOrder(orderId);
  if (current && patch.status) {
    stamped = mergeStatusChangePatch(current, patch);
  }
  if (isFirestoreActive()) {
    await fbUpdate(ORDERS, orderId, { ...stamped, updated_at: new Date().toISOString() });
    if (b2b) scheduleB2bPortalSync(b2b.organizationId, b2b.customerId);
    return;
  }
  patchLocalOrder(orderId, stamped);
}

/** Guarda diagnóstico + presupuesto, marcando estado diagnostico. */
export async function saveDiagnosis(
  orderId: string,
  draft: DiagnosisDraft,
  organizationId: string,
  customerId: string,
  userId: string | null = null,
): Promise<void> {
  const current = await getRepairOrder(orderId);
  if (!current) return;

  const needsParts = draft.budgetItems.some(
    (item) => item.kind === 'repuesto' && Number(item.amount) > 0,
  );
  const status: RepairOrderStatus =
    draft.approvalStatus === 'enviado'
      ? 'esperando_aprobacion'
      : draft.approvalStatus === 'aprobado'
        ? needsParts
          ? 'esperando_repuesto'
          : 'en_reparacion'
        : 'diagnostico';
  const basePatch = { ...diagnosisPatch(draft), status };
  const merged = { ...current, ...basePatch } as RepairOrder;
  const electroPatch = applyElectroDiagnosisSideEffects(merged, draft);
  const biciPatch = applyBiciDiagnosisSideEffects(merged);
  const carPatch = applyCarroDiagnosisSideEffects(merged);
  await applyPatch(orderId, { ...basePatch, ...electroPatch, ...biciPatch, ...carPatch }, { organizationId, customerId });
  await logOrderEvent({
    organizationId,
    orderId,
    userId,
    eventType: 'STATUS_CHANGED',
    description: `Diagnóstico guardado (${draft.components.length} componentes)`,
  }).catch(() => undefined);
}

/** Genera token seguro, marca ESPERANDO APROBACIÓN y devuelve el token. */
export async function sendDiagnosisToClient(
  order: RepairOrder,
  draft: DiagnosisDraft,
  organizationId: string,
  userId: string | null = null,
): Promise<string> {
  const now = new Date().toISOString();
  const useToken = await resolveShareTokenForSend(order, draft.shareToken);
  const next: DiagnosisDraft = {
    ...draft,
    shareToken: useToken,
    approvalStatus: 'enviado',
    sentAt: now,
    decidedAt: null,
    rejectionReason: null,
  };
  const patch: Partial<RepairOrder> = {
    ...diagnosisPatch(next),
    ...applyElectroDiagnosisSideEffects({ ...order, ...diagnosisPatch(next) } as RepairOrder, next),
    ...applyBiciDiagnosisSideEffects({ ...order, ...diagnosisPatch(next) } as RepairOrder),
    ...applyCarroDiagnosisSideEffects({ ...order, ...diagnosisPatch(next) } as RepairOrder),
    status: 'esperando_aprobacion',
    share_token_created_at: order.share_token_created_at ?? now,
  };
  await applyPatch(order.id, patch, { organizationId, customerId: order.customer_id });

  if (isFirestoreActive()) {
    await upsertShareSnapshot({ ...order, ...patch }, useToken, organizationId, patch);
  }

  await logOrderEvent({
    organizationId,
    orderId: order.id,
    userId,
    eventType: 'WHATSAPP_SENT',
    description: `Presupuesto enviado al cliente (${shortShareId(useToken)})`,
  }).catch(() => undefined);
  return useToken;
}

/** El cliente aprueba o rechaza desde el portal público. */
export async function decideApproval(
  token: string,
  decision: 'aprobado' | 'rechazado',
  reason = '',
): Promise<RepairOrder | null> {
  const order = await getOrderByShareToken(token);
  if (!order) return null;
  const budget = Array.isArray(order.diagnosis_budget) ? order.diagnosis_budget : [];
  const needsParts = budget.some((item) => item.kind === 'repuesto' && Number(item.amount) > 0);
  const nextStatus: RepairOrderStatus =
    decision === 'aprobado' ? (needsParts ? 'esperando_repuesto' : 'en_reparacion') : 'diagnostico';
  const patch: Partial<RepairOrder> = {
    approval_status: decision,
    approval_decided_at: new Date().toISOString(),
    rejection_reason: decision === 'rechazado' ? reason || 'Sin motivo' : null,
    status: nextStatus,
    ...portalDecisionTimestamps(decision),
  };
  const updated = await applySharePatch(token, patch);
  if (updated?.organization_id && updated.id) {
    await logOrderEvent({
      organizationId: updated.organization_id,
      orderId: updated.id,
      userId: null,
      eventType: 'STATUS_CHANGED',
      description:
        decision === 'aprobado'
          ? 'Cliente aprobó el presupuesto desde el portal'
          : `Cliente rechazó el presupuesto${reason ? `: ${reason}` : ''}`,
    }).catch(() => undefined);
  }
  return updated;
}

export function defaultDiagnosis(technician: string): DiagnosisDraft {
  return emptyDiagnosis(technician);
}

export function newBudgetItem(kind: BudgetItem['kind']): BudgetItem {
  return { id: crypto.randomUUID(), kind, label: '', amount: 0 };
}
