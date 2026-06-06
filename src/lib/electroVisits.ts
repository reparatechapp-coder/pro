import type { RepairOrder } from '../types/database';
import type { DiagnosisDraft } from '../types/diagnosis';
import { resolveElectroOnSite } from '../data/diagnosticTemplates/electro';

export type ElectroServiceRecommendation = 'reparar' | 'reemplazar';

export interface ElectroSecondVisitSnapshot {
  pendingCount: number;
  scheduledCount: number;
  completedPendingCount: number;
  value: number;
  orderIds: string[];
}

const ELECTRO_DEVICE_HINT =
  /nevera|lavadora|secadora|microondas|aire|estufa|electro/i;

export function isElectrodomesticosOrder(order: Pick<RepairOrder, 'device_type' | 'profile_data'>): boolean {
  const pd = order.profile_data ?? {};
  if (pd.attentionMode || pd.onSite) return true;
  const dt = String(order.device_type ?? '');
  return ELECTRO_DEVICE_HINT.test(dt);
}

export function orderOnSite(order: Pick<RepairOrder, 'profile_data'>): boolean {
  return resolveElectroOnSite({ profileData: order.profile_data ?? {} });
}

/** Side effects al guardar diagnóstico (vertical electro). */
export function applyElectroDiagnosisSideEffects(
  order: RepairOrder,
  draft: DiagnosisDraft,
): Partial<RepairOrder> {
  if (!isElectrodomesticosOrder(order)) return {};

  const patch: Partial<RepairOrder> = {};
  const onSite = orderOnSite(order);

  if (onSite) {
    patch.visit_required = true;
    if (draft.symptomId && !order.visit_completed) {
      patch.visit_completed = true;
      patch.visit_completed_at = order.visit_completed_at ?? new Date().toISOString();
    }
  }

  const needsParts = draft.budgetItems.some(
    (item) => item.kind === 'repuesto' && Number(item.amount) > 0,
  );
  if (onSite && needsParts) {
    patch.second_visit_required = true;
  }

  if (draft.serviceRecommendation) {
    patch.diagnosis_recommendation = draft.serviceRecommendation;
  }

  return patch;
}

/** Al cerrar recepción con domicilio. */
export function applyElectroReceptionSideEffects(
  order: Pick<RepairOrder, 'profile_data'>,
): Partial<RepairOrder> {
  if (!isElectrodomesticosOrder(order)) return {};
  if (!orderOnSite(order)) return {};
  return { visit_required: true, visit_completed: false };
}

export function buildElectroSecondVisitSnapshot(orders: RepairOrder[]): ElectroSecondVisitSnapshot {
  const active = orders.filter(
    (o) =>
      isElectrodomesticosOrder(o) &&
      o.status !== 'entregado' &&
      o.second_visit_required === true &&
      !o.second_visit_completed_at,
  );
  const scheduledCount = active.filter((o) => Boolean(o.second_visit_scheduled_at)).length;
  const value = active.reduce((s, o) => s + (o.diagnosis_total ?? o.estimated_cost ?? 0), 0);
  return {
    pendingCount: active.length,
    scheduledCount,
    completedPendingCount: active.length - scheduledCount,
    value,
    orderIds: active.map((o) => o.id),
  };
}

/** Sugiere «reemplazar» cuando el hallazgo o el total lo ameritan. */
export function suggestElectroReplacement(
  findingId: string | null | undefined,
  budgetTotal: number,
): boolean {
  if (findingId === 'elec_compresor') return true;
  if (budgetTotal >= 450_000) return true;
  return false;
}

export function electroRecommendationLabel(rec: ElectroServiceRecommendation | null | undefined): string {
  if (rec === 'reemplazar') return 'Reemplazar equipo (no reparar)';
  if (rec === 'reparar') return 'Reparar';
  return '';
}
