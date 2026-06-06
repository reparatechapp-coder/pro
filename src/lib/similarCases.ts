import type { RepairOrder } from '../types/database';
import type { DiagnosticTemplatePack } from '../data/diagnosticTemplates/types';

export interface SimilarCaseBucket {
  findingId: string;
  label: string;
  count: number;
  pct: number;
}

export interface SimilarCasesResult {
  total: number;
  distribution: SimilarCaseBucket[];
  avgMinutes: number | null;
  avgCost: number | null;
}

const MIN_CASES = 3;

function diagnosisDurationMinutes(ro: RepairOrder): number | null {
  const start = ro.reception_finished_at ?? ro.reception_completed_at;
  const end = ro.diagnosis_sent_at;
  if (!start || !end) return null;
  const a = new Date(start).getTime();
  const b = new Date(end).getTime();
  if (Number.isNaN(a) || Number.isNaN(b) || b <= a) return null;
  return Math.round((b - a) / 60_000);
}

function isClosedCase(ro: RepairOrder): boolean {
  return ro.status === 'entregado' || Boolean(ro.closed_at);
}

/** Estadísticas de hallazgos similares en el historial del taller (sin IA). */
export function buildSimilarCases(
  orders: RepairOrder[],
  pack: DiagnosticTemplatePack,
  input: {
    symptomId: string;
    contextKey: string;
    brand?: string;
    model?: string;
  },
): SimilarCasesResult {
  const labels = pack.findingLabels;
  const brand = (input.brand ?? '').trim().toLowerCase();
  const model = (input.model ?? '').trim().toLowerCase();

  let pool = orders.filter(
    (o) =>
      isClosedCase(o) &&
      o.diagnosis_symptom_id === input.symptomId &&
      Boolean(o.diagnosis_finding_id) &&
      pack.resolveContextFromOrder(o) === input.contextKey,
  );

  if (brand) {
    const withBrand = pool.filter((o) => (o.device_brand ?? '').toLowerCase() === brand);
    if (withBrand.length >= MIN_CASES) pool = withBrand;
  }
  if (model && pool.length >= MIN_CASES) {
    const withModel = pool.filter((o) => (o.device_model ?? '').toLowerCase().includes(model));
    if (withModel.length >= MIN_CASES) pool = withModel;
  }

  const total = pool.length;
  if (total === 0) {
    return { total: 0, distribution: [], avgMinutes: null, avgCost: null };
  }

  const counts = new Map<string, number>();
  let minutesSum = 0;
  let minutesN = 0;
  let costSum = 0;
  let costN = 0;

  for (const o of pool) {
    const fid = o.diagnosis_finding_id!;
    counts.set(fid, (counts.get(fid) ?? 0) + 1);
    const mins = diagnosisDurationMinutes(o);
    if (mins != null) {
      minutesSum += mins;
      minutesN += 1;
    }
    const cost = o.diagnosis_total ?? o.estimated_cost;
    if (typeof cost === 'number' && cost > 0) {
      costSum += cost;
      costN += 1;
    }
  }

  const distribution: SimilarCaseBucket[] = [...counts.entries()]
    .map(([findingId, count]) => ({
      findingId,
      label: labels[findingId] ?? findingId,
      count,
      pct: Math.round((count / total) * 100),
    }))
    .sort((a, b) => b.count - a.count);

  return {
    total,
    distribution,
    avgMinutes: minutesN > 0 ? Math.round(minutesSum / minutesN) : null,
    avgCost: costN > 0 ? Math.round(costSum / costN) : null,
  };
}
