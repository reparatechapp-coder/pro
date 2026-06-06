import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from './AuthContext';
import {
  applyBranchFilter,
  getBranchFilterState,
  setBranchFilterState,
  subscribeBranchFilter,
  type BranchFilterMode,
} from '../lib/branchFilter';
import {
  branchLabel,
  ensureDefaultBranch,
  getActiveBranchId,
  getBranchFilterMode,
  listBranches,
  setActiveBranchId,
  setBranchFilterMode,
} from '../services/branches';
import type { RepairOrder } from '../types/database';
import type { WorkshopBranch } from '../types/branch';

interface BranchState {
  branches: WorkshopBranch[];
  activeBranch: WorkshopBranch | null;
  filterMode: BranchFilterMode;
  loading: boolean;
  setActiveBranch: (branchId: string) => void;
  setFilterMode: (mode: BranchFilterMode) => void;
  filterOrders: (orders: RepairOrder[]) => RepairOrder[];
  reloadBranches: () => Promise<void>;
  activeBranchId: string | null;
}

const BranchContext = createContext<BranchState | null>(null);

function syncFilterToModule(orgId: string, mode: BranchFilterMode, branchId: string | null): void {
  setBranchFilterMode(orgId, mode);
  setBranchFilterState({
    mode,
    branchId: mode === 'branch' ? branchId : null,
  });
}

export function BranchProvider({ children }: { children: ReactNode }) {
  const { organizationId: orgId } = useAuth();
  const [branches, setBranches] = useState<WorkshopBranch[]>([]);
  const [activeBranchId, setActiveBranchIdState] = useState<string | null>(null);
  const [filterMode, setFilterModeState] = useState<BranchFilterMode>('all');
  const [loading, setLoading] = useState(true);

  const reloadBranches = useCallback(async () => {
    if (!orgId) {
      setBranches([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      await ensureDefaultBranch(orgId);
      const list = await listBranches(orgId);
      setBranches(list);
      const activeId = getActiveBranchId(orgId) ?? list.find((b) => b.is_default)?.id ?? list[0]?.id ?? null;
      setActiveBranchIdState(activeId);
      const mode = getBranchFilterMode(orgId);
      setFilterModeState(mode);
      syncFilterToModule(orgId, mode, activeId);
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    void reloadBranches();
  }, [reloadBranches]);

  useEffect(() => {
    if (!orgId) return;
    return subscribeBranchFilter(() => {
      const s = getBranchFilterState();
      setFilterModeState(s.mode);
    });
  }, [orgId]);

  const setActiveBranch = useCallback(
    (branchId: string) => {
      if (!orgId) return;
      setActiveBranchId(orgId, branchId);
      setActiveBranchIdState(branchId);
      syncFilterToModule(orgId, filterMode, branchId);
    },
    [orgId, filterMode],
  );

  const setFilterMode = useCallback(
    (mode: BranchFilterMode) => {
      if (!orgId) return;
      setFilterModeState(mode);
      syncFilterToModule(orgId, mode, activeBranchId);
    },
    [orgId, activeBranchId],
  );

  const activeBranch = useMemo(
    () => branches.find((b) => b.id === activeBranchId) ?? null,
    [branches, activeBranchId],
  );

  const value = useMemo<BranchState>(
    () => ({
      branches,
      activeBranch,
      filterMode,
      loading,
      setActiveBranch,
      setFilterMode,
      filterOrders: applyBranchFilter,
      reloadBranches,
      activeBranchId,
    }),
    [
      branches,
      activeBranch,
      filterMode,
      loading,
      setActiveBranch,
      setFilterMode,
      reloadBranches,
      activeBranchId,
    ],
  );

  return <BranchContext.Provider value={value}>{children}</BranchContext.Provider>;
}

export function useBranch(): BranchState {
  const ctx = useContext(BranchContext);
  if (!ctx) throw new Error('useBranch debe usarse dentro de BranchProvider');
  return ctx;
}

export function useBranchOptional(): BranchState | null {
  return useContext(BranchContext);
}

export { branchLabel };
