import type { RepairOrder } from '../types/database';

export type BranchFilterMode = 'all' | 'branch';

export interface BranchFilterState {
  mode: BranchFilterMode;
  branchId: string | null;
}

let state: BranchFilterState = { mode: 'all', branchId: null };

export function setBranchFilterState(next: BranchFilterState): void {
  state = { ...next };
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('reparatech-branch-filter'));
  }
}

export function getBranchFilterState(): BranchFilterState {
  return { ...state };
}

export function applyBranchFilter(orders: RepairOrder[]): RepairOrder[] {
  if (state.mode === 'all' || !state.branchId) return orders;
  return orders.filter((o) => o.branch_id === state.branchId || !o.branch_id);
}

export function subscribeBranchFilter(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const h = () => onChange();
  window.addEventListener('reparatech-branch-filter', h);
  return () => window.removeEventListener('reparatech-branch-filter', h);
}
