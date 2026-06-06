import type { WhereFilterOp } from 'firebase/firestore';

function nowIso(): string {
  return new Date().toISOString();
}

const MIRROR_KEY = 'reparatech-offline-mirror';

interface MirrorStore {
  docs: Record<string, Record<string, unknown>>;
}

function docKey(col: string, id: string): string {
  return `${col}:${id}`;
}

function load(): MirrorStore {
  try {
    const raw = localStorage.getItem(MIRROR_KEY);
    if (raw) return JSON.parse(raw) as MirrorStore;
  } catch {
    /* ignore */
  }
  return { docs: {} };
}

function save(store: MirrorStore): void {
  localStorage.setItem(MIRROR_KEY, JSON.stringify(store));
}

export function mirrorGet<T>(col: string, id: string): T | null {
  const row = load().docs[docKey(col, id)];
  return row ? ({ id, ...row } as T) : null;
}

export function mirrorUpsert(col: string, id: string, data: Record<string, unknown>): void {
  const store = load();
  const key = docKey(col, id);
  const prev = store.docs[key] ?? {};
  store.docs[key] = {
    ...prev,
    ...data,
    id,
    updated_at: nowIso(),
  };
  save(store);
}

export function mirrorMerge(col: string, id: string, patch: Record<string, unknown>): void {
  mirrorUpsert(col, id, patch);
}

export function mirrorRemove(col: string, id: string): void {
  const store = load();
  delete store.docs[docKey(col, id)];
  save(store);
}

export function mirrorHydrate<T extends { id: string }>(col: string, rows: T[]): void {
  const store = load();
  for (const row of rows) {
    const { id, ...rest } = row;
    store.docs[docKey(col, id)] = { ...rest, id };
  }
  save(store);
}

export function mirrorListWhere<T>(
  col: string,
  conditions: [string, WhereFilterOp, unknown][],
): T[] {
  const prefix = `${col}:`;
  const rows: T[] = [];
  for (const [key, data] of Object.entries(load().docs)) {
    if (!key.startsWith(prefix)) continue;
    let ok = true;
    for (const [field, op, value] of conditions) {
      const v = data[field];
      if (op === '==') {
        if (v !== value) ok = false;
      } else if (op === 'in' && Array.isArray(value)) {
        if (!value.includes(v)) ok = false;
      }
    }
    if (ok) rows.push({ id: data.id as string, ...data } as T);
  }
  return rows;
}
