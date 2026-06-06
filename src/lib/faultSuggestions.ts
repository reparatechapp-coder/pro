import type { RepairOrder } from '../types/database';

export interface FaultSuggestion {
  declaredFault: string;
  repairWork: string;
  orderNumber: string;
  count: number;
}

const STOP = new Set(
  'de la el en y a con por para sin que es un una del las los sus su al lo le'.split(' '),
);

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9áéíóúñü\s]/gi, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !STOP.has(w));
}

/** F36 — Sugerencias por historial del taller (mismo modelo / fallas similares). */
export function suggestFaultsFromHistory(
  orders: RepairOrder[],
  input: { brand?: string; model?: string; declaredFault?: string },
  limit = 5,
): FaultSuggestion[] {
  const brand = (input.brand ?? '').trim().toLowerCase();
  const model = (input.model ?? '').trim().toLowerCase();
  const faultTokens = tokens(input.declaredFault ?? '');
  if (!brand && !model && faultTokens.length === 0) return [];

  const pool = orders.filter((o) => {
    if (!o.failure_reported?.trim()) return false;
    if (brand && (o.device_brand ?? '').toLowerCase() !== brand) return false;
    if (model && !(o.device_model ?? '').toLowerCase().includes(model)) return false;
    return true;
  });

  const scored = new Map<string, FaultSuggestion>();

  for (const o of pool) {
    const key = `${o.failure_reported}|${o.repair_description ?? ''}`;
    const ot = tokens(o.failure_reported);
    const overlap =
      faultTokens.length === 0
        ? 1
        : ot.filter((t) => faultTokens.includes(t)).length / Math.max(faultTokens.length, 1);
    if (overlap < 0.25 && faultTokens.length > 0) continue;

    const prev = scored.get(key);
    if (prev) prev.count += 1;
    else {
      scored.set(key, {
        declaredFault: o.failure_reported,
        repairWork: o.repair_description ?? '',
        orderNumber: o.order_number,
        count: 1,
      });
    }
  }

  return [...scored.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}
