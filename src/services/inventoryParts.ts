import { isFirestoreActive } from '../lib/firebase';
import { fbCreate, fbDelete, fbGet, fbListWhere, fbUpdate, genId, nowIso, sortByDesc } from '../lib/firestore';
import type { InventoryPart } from '../types/inventory';

const PARTS = 'inventory_parts';
const LOCAL_KEY = 'reparatech-local-db';

function loadParts(): InventoryPart[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? ((JSON.parse(raw) as { inventory_parts?: InventoryPart[] }).inventory_parts ?? []) : [];
  } catch {
    return [];
  }
}

function saveParts(rows: InventoryPart[]): void {
  const raw = localStorage.getItem(LOCAL_KEY);
  const base = raw ? JSON.parse(raw) : {};
  localStorage.setItem(LOCAL_KEY, JSON.stringify({ ...base, inventory_parts: rows }));
}

export async function listInventoryParts(orgId: string): Promise<InventoryPart[]> {
  if (isFirestoreActive()) {
    const rows = await fbListWhere<InventoryPart>(PARTS, [['organization_id', '==', orgId]]);
    return sortByDesc(rows, 'updated_at');
  }
  return loadParts()
    .filter((p) => p.organization_id === orgId)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

export async function getInventoryPart(id: string): Promise<InventoryPart | null> {
  if (isFirestoreActive()) return fbGet<InventoryPart>(PARTS, id);
  return loadParts().find((p) => p.id === id) ?? null;
}

export async function upsertInventoryPart(
  orgId: string,
  input: {
    id?: string;
    sku: string;
    name: string;
    profile_id?: string | null;
    category?: string | null;
    section_id?: string | null;
    qty_on_hand: number;
    min_qty: number;
    unit_cost: number;
    location?: string | null;
    notes?: string | null;
  },
): Promise<InventoryPart> {
  const row = {
    organization_id: orgId,
    sku: input.sku.trim(),
    name: input.name.trim(),
    profile_id: input.profile_id ?? null,
    category: input.category?.trim() || null,
    section_id: input.section_id ?? null,
    qty_on_hand: Math.max(0, input.qty_on_hand),
    min_qty: Math.max(0, input.min_qty),
    unit_cost: Math.max(0, input.unit_cost),
    location: input.location?.trim() || null,
    notes: input.notes?.trim() || null,
  };

  if (isFirestoreActive()) {
    if (input.id) {
      await fbUpdate(PARTS, input.id, row);
      return (await fbGet<InventoryPart>(PARTS, input.id)) as InventoryPart;
    }
    return (await fbCreate(PARTS, row)) as unknown as InventoryPart;
  }

  const all = loadParts();
  const t = nowIso();
  if (input.id) {
    const idx = all.findIndex((p) => p.id === input.id);
    if (idx >= 0) {
      all[idx] = { ...all[idx], ...row, updated_at: t };
      saveParts(all);
      return all[idx];
    }
  }
  const created: InventoryPart = {
    id: genId(),
    ...row,
    section_id: row.section_id ?? null,
    created_at: t,
    updated_at: t,
  };
  all.unshift(created);
  saveParts(all);
  return created;
}

export async function adjustStock(partId: string, delta: number): Promise<InventoryPart | null> {
  const part = await getInventoryPart(partId);
  if (!part) return null;
  return upsertInventoryPart(part.organization_id, {
    id: part.id,
    sku: part.sku,
    name: part.name,
    category: part.category,
    section_id: part.section_id,
    qty_on_hand: part.qty_on_hand + delta,
    min_qty: part.min_qty,
    unit_cost: part.unit_cost,
    location: part.location,
    notes: part.notes,
  });
}

export async function deleteInventoryPart(id: string): Promise<void> {
  if (isFirestoreActive()) {
    await fbDelete(PARTS, id);
    return;
  }
  saveParts(loadParts().filter((p) => p.id !== id));
}

export async function listLowStock(orgId: string): Promise<InventoryPart[]> {
  const all = await listInventoryParts(orgId);
  return all.filter((p) => p.min_qty > 0 && p.qty_on_hand <= p.min_qty);
}

/** Catálogo demo si el taller no tiene piezas. */
export async function seedInventoryDemo(
  orgId: string,
  profileId: string,
  sectionIds?: { byName: Record<string, string> },
): Promise<void> {
  const existing = await listInventoryParts(orgId);
  if (existing.length > 0) return;

  const sid = (name: string) => sectionIds?.byName[name] ?? null;
  const base = {
    category: null as string | null,
    location: null as string | null,
    notes: null as string | null,
  };

  const seeds =
    profileId === 'taller-vehiculos'
      ? [
          {
            ...base,
            sku: 'FLT-001',
            name: 'Filtro de aceite universal',
            section_id: sid('Filtros y fluidos'),
            qty_on_hand: 4,
            min_qty: 2,
            unit_cost: 28000,
          },
          {
            ...base,
            sku: 'PAD-FR',
            name: 'Pastillas freno delanteras',
            section_id: sid('Frenos'),
            qty_on_hand: 1,
            min_qty: 2,
            unit_cost: 95000,
          },
        ]
      : profileId === 'electrodomesticos'
        ? [
            {
              ...base,
              sku: 'COMP-FR',
              name: 'Compresor nevera genérico',
              section_id: sid('Refrigeración'),
              qty_on_hand: 0,
              min_qty: 1,
              unit_cost: 180000,
            },
            {
              ...base,
              sku: 'RES-COC',
              name: 'Resistencia cocina',
              section_id: sid('Cocina'),
              qty_on_hand: 3,
              min_qty: 2,
              unit_cost: 45000,
            },
          ]
        : profileId === 'garantias'
          ? [
              {
                ...base,
                sku: 'DOC-ACTA',
                name: 'Acta de recepción impresa',
                section_id: sid('Documentación'),
                qty_on_hand: 50,
                min_qty: 10,
                unit_cost: 500,
              },
            ]
          : [
              {
                ...base,
                sku: 'PANT-SAM',
                name: 'Display Samsung A series',
                section_id: sid('Pantallas'),
                qty_on_hand: 2,
                min_qty: 3,
                unit_cost: 120000,
              },
              {
                ...base,
                sku: 'BAT-IPH',
                name: 'Batería iPhone 11',
                section_id: sid('Baterías'),
                qty_on_hand: 1,
                min_qty: 2,
                unit_cost: 85000,
              },
              {
                ...base,
                sku: 'PORT-TC',
                name: 'Puerto USB-C',
                section_id: sid('Cargadores y puertos'),
                qty_on_hand: 8,
                min_qty: 5,
                unit_cost: 15000,
              },
            ];

  for (const s of seeds) {
    await upsertInventoryPart(orgId, { ...s, profile_id: profileId });
  }
}
