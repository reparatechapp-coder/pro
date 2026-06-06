import { isFirestoreActive } from '../lib/firebase';
import { fbCreate, fbDelete, fbGet, fbListWhere, fbUpdate, genId, nowIso } from '../lib/firestore';
import { PROFILE_SECTION_NAMES } from '../lib/inventoryProfile';
import type { InventorySection } from '../types/inventory';
import { listInventoryParts, upsertInventoryPart } from './inventoryParts';

const COL = 'inventory_sections';
const LOCAL_KEY = 'reparatech-local-db';

function loadSections(): InventorySection[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw
      ? ((JSON.parse(raw) as { inventory_sections?: InventorySection[] }).inventory_sections ?? [])
      : [];
  } catch {
    return [];
  }
}

function saveSections(rows: InventorySection[]): void {
  const raw = localStorage.getItem(LOCAL_KEY);
  const base = raw ? JSON.parse(raw) : {};
  localStorage.setItem(LOCAL_KEY, JSON.stringify({ ...base, inventory_sections: rows }));
}

export async function listInventorySections(orgId: string): Promise<InventorySection[]> {
  if (isFirestoreActive()) {
    const rows = await fbListWhere<InventorySection>(COL, [['organization_id', '==', orgId]]);
    return rows.sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
  }
  return loadSections()
    .filter((s) => s.organization_id === orgId)
    .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
}

export async function upsertInventorySection(
  orgId: string,
  input: { id?: string; name: string; sort_order?: number; profile_id?: string | null },
): Promise<InventorySection> {
  const name = input.name.trim();
  if (!name) throw new Error('Nombre de sección obligatorio');

  const existing = await listInventorySections(orgId);
  const dup = existing.find(
    (s) => s.name.toLowerCase() === name.toLowerCase() && s.id !== input.id,
  );
  if (dup) throw new Error('Ya existe una sección con ese nombre');

  const row = {
    organization_id: orgId,
    name,
    sort_order: input.sort_order ?? existing.length,
    profile_id: input.profile_id ?? null,
  };

  if (isFirestoreActive()) {
    if (input.id) {
      await fbUpdate(COL, input.id, { ...row, updated_at: nowIso() });
      return (await fbGet<InventorySection>(COL, input.id)) as InventorySection;
    }
    return (await fbCreate(COL, row)) as unknown as InventorySection;
  }

  const all = loadSections();
  const t = nowIso();
  if (input.id) {
    const idx = all.findIndex((s) => s.id === input.id);
    if (idx >= 0) {
      all[idx] = { ...all[idx], ...row, updated_at: t };
      saveSections(all);
      return all[idx];
    }
  }
  const created: InventorySection = { id: genId(), ...row, created_at: t, updated_at: t };
  all.push(created);
  saveSections(all);
  return created;
}

export async function deleteInventorySection(orgId: string, sectionId: string): Promise<void> {
  const parts = await listInventoryParts(orgId);
  for (const p of parts) {
    if (p.section_id === sectionId) {
      await upsertInventoryPart(orgId, {
        id: p.id,
        sku: p.sku,
        name: p.name,
        section_id: null,
        qty_on_hand: p.qty_on_hand,
        min_qty: p.min_qty,
        unit_cost: p.unit_cost,
        location: p.location,
        notes: p.notes,
      });
    }
  }

  if (isFirestoreActive()) {
    await fbDelete(COL, sectionId);
    return;
  }
  saveSections(loadSections().filter((s) => s.id !== sectionId));
}

/** Crea secciones faltantes del perfil activo (no bloquea otros perfiles en la misma org). */
export async function seedInventorySections(orgId: string, profileId: string): Promise<InventorySection[]> {
  const existing = await listInventorySections(orgId);
  const names = PROFILE_SECTION_NAMES[profileId] ?? PROFILE_SECTION_NAMES.electronicos;
  const byName = new Map(existing.map((s) => [s.name.toLowerCase(), s]));

  for (let i = 0; i < names.length; i++) {
    const name = names[i];
    if (!byName.has(name.toLowerCase())) {
      const created = await upsertInventorySection(orgId, {
        name,
        sort_order: existing.length + i,
        profile_id: profileId,
      });
      existing.push(created);
      byName.set(name.toLowerCase(), created);
    }
  }

  return existing.sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name, 'es'));
}
