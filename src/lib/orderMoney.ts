import type { RepairOrder } from '../types/database';
import { budgetTotals, type BudgetItem } from '../types/diagnosis';
import type { ServiceOrder } from '../types/order';

/** Monto a cobrar (presupuesto / diagnóstico + recargo %). */
export function orderChargeAmount(
  ro: Pick<RepairOrder, 'diagnosis_total' | 'estimated_cost'> | null,
  order?: Pick<ServiceOrder, 'budget' | 'surchargePercent'>,
): number {
  const base =
    ro?.diagnosis_total ??
    ro?.estimated_cost ??
    order?.budget ??
    0;
  const pct = order?.surchargePercent ?? 0;
  const surcharge = Math.round(base * (pct / 100));
  return base + surcharge;
}

export function marginFromBudget(items: BudgetItem[]): ReturnType<typeof budgetTotals> {
  return budgetTotals(items);
}

export { formatCurrency as formatMoney, formatWithTaxHint } from './currency';
