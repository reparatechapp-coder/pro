import { isFirestoreActive } from '../lib/firebase';
import { fbCreate, fbDelete, fbGet, fbListWhere, fbUpdate, genId, nowIso } from '../lib/firestore';
import type { BranchInput, WorkshopBranch } from '../types/branch';

const COL = 'workshop_branches';
const ACTIVE_KEY = 'reparatech-active-branch';
const MODE_KEY = 'reparatech-branch-mode';

function storageKey(orgId: string, suffix: string): string {
  return `${suffix}-${orgId}`;
}

function loadLocalBranches(orgId: string): WorkshopBranch[] {
  try {
    const raw = localStorage.getItem(storageKey(orgId, 'reparatech-branches'));
    if (raw) return JSON.parse(raw) as WorkshopBranch[];
  } catch {
    /* ignore */
  }
  return [];
}

function saveLocalBranches(orgId: string, rows: WorkshopBranch[]): void {
  localStorage.setItem(storageKey(orgId, 'reparatech-branches'), JSON.stringify(rows));
}

export function getActiveBranchId(orgId: string): string | null {
  return localStorage.getItem(storageKey(orgId, ACTIVE_KEY));
}

export function setActiveBranchId(orgId: string, branchId: string | null): void {
  if (branchId) localStorage.setItem(storageKey(orgId, ACTIVE_KEY), branchId);
  else localStorage.removeItem(storageKey(orgId, ACTIVE_KEY));
}

export function getBranchFilterMode(orgId: string): 'all' | 'branch' {
  const m = localStorage.getItem(storageKey(orgId, MODE_KEY));
  return m === 'branch' ? 'branch' : 'all';
}

export function setBranchFilterMode(orgId: string, mode: 'all' | 'branch'): void {
  localStorage.setItem(storageKey(orgId, MODE_KEY), mode);
}

export async function listBranches(orgId: string): Promise<WorkshopBranch[]> {
  if (isFirestoreActive()) {
    const rows = await fbListWhere<WorkshopBranch>(COL, [['organization_id', '==', orgId]]);
    return rows.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }
  return loadLocalBranches(orgId).sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export async function ensureDefaultBranch(orgId: string): Promise<WorkshopBranch> {
  const list = await listBranches(orgId);
  const existing = list.find((b) => b.is_default) ?? list[0];
  if (existing) {
    if (!getActiveBranchId(orgId)) setActiveBranchId(orgId, existing.id);
    return existing;
  }

  const branch: WorkshopBranch = {
    id: genId(),
    organization_id: orgId,
    name: 'Sede principal',
    code: 'MAIN',
    is_default: true,
    created_at: nowIso(),
    updated_at: nowIso(),
  };

  if (isFirestoreActive()) {
    await fbCreate(COL, { ...branch }, branch.id);
  } else {
    saveLocalBranches(orgId, [branch]);
  }
  setActiveBranchId(orgId, branch.id);
  return branch;
}

export async function upsertBranch(orgId: string, input: BranchInput, id?: string): Promise<WorkshopBranch> {
  const t = nowIso();
  const payload = {
    organization_id: orgId,
    name: input.name.trim(),
    code: input.code.trim().toUpperCase() || 'SUC',
    address: input.address?.trim() ?? '',
    phone: input.phone?.trim() ?? '',
    updated_at: t,
  };

  if (isFirestoreActive()) {
    if (id) {
      await fbUpdate(COL, id, payload);
      return (await fbGet<WorkshopBranch>(COL, id)) as WorkshopBranch;
    }
    const created = (await fbCreate(COL, {
      ...payload,
      is_default: false,
    })) as unknown as WorkshopBranch;
    return created;
  }

  const list = loadLocalBranches(orgId);
  if (id) {
    const idx = list.findIndex((b) => b.id === id);
    if (idx < 0) throw new Error('Sucursal no encontrada');
    list[idx] = { ...list[idx], ...payload, id };
    saveLocalBranches(orgId, list);
    return list[idx];
  }
  const branch: WorkshopBranch = {
    id: genId(),
    ...payload,
    is_default: list.length === 0,
    created_at: t,
  };
  list.push(branch);
  saveLocalBranches(orgId, list);
  return branch;
}

export async function deleteBranch(orgId: string, branchId: string): Promise<void> {
  const list = await listBranches(orgId);
  if (list.length <= 1) throw new Error('Debe existir al menos una sucursal');
  const target = list.find((b) => b.id === branchId);
  if (target?.is_default) throw new Error('No puedes eliminar la sede principal');

  if (isFirestoreActive()) {
    await fbDelete(COL, branchId);
  } else {
    saveLocalBranches(orgId, list.filter((b) => b.id !== branchId));
  }

  if (getActiveBranchId(orgId) === branchId) {
    const fallback = list.find((b) => b.id !== branchId);
    if (fallback) setActiveBranchId(orgId, fallback.id);
  }
}

export function branchLabel(branch: WorkshopBranch | null | undefined): string {
  if (!branch) return '';
  return branch.code ? `${branch.name} (${branch.code})` : branch.name;
}
