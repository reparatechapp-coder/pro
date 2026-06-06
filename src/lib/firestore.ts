import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
  type Firestore,
  type UpdateData,
  type WhereFilterOp,
} from 'firebase/firestore';
import { getDb, isFirestoreActive } from './firebase';
import { isNetworkOnline, isRetryableNetworkError } from './network';
import {
  mirrorGet,
  mirrorHydrate,
  mirrorMerge,
  mirrorRemove,
  mirrorUpsert,
  mirrorListWhere,
} from './offlineMirror';
import { enqueueOfflineOp } from './offlineQueue';

export function nowIso(): string {
  return new Date().toISOString();
}

export function genId(): string {
  return crypto.randomUUID();
}

/** Quita undefined (Firestore los rechaza) y normaliza a objeto plano. */
function clean<T extends Record<string, unknown>>(data: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function requireDb(): Firestore {
  const db = getDb();
  if (!db) throw new Error('Firebase no configurado');
  return db;
}

function useOfflineWrites(): boolean {
  return isFirestoreActive();
}

/** Escritura directa a Firestore (usada al vaciar la cola). */
export async function fbCreateRaw<T extends Record<string, unknown>>(
  col: string,
  data: T,
  id: string,
): Promise<void> {
  const t = nowIso();
  const payload = clean({ created_at: t, updated_at: t, ...data, id });
  await setDoc(doc(requireDb(), col, id), payload);
  mirrorUpsert(col, id, payload);
}

export async function fbSetRaw<T extends Record<string, unknown>>(
  col: string,
  id: string,
  data: T,
): Promise<void> {
  const payload = clean({ ...data, id });
  await setDoc(doc(requireDb(), col, id), payload);
  mirrorUpsert(col, id, payload);
}

export async function fbUpdateRaw<T extends Record<string, unknown>>(
  col: string,
  id: string,
  patch: T,
): Promise<void> {
  const payload = clean({ ...patch, updated_at: nowIso() });
  await updateDoc(
    doc(requireDb(), col, id),
    payload as unknown as UpdateData<Record<string, unknown>>,
  );
  mirrorMerge(col, id, payload);
}

export async function fbDeleteRaw(col: string, id: string): Promise<void> {
  await deleteDoc(doc(requireDb(), col, id));
  mirrorRemove(col, id);
}

export async function fbGet<T>(col: string, id: string): Promise<T | null> {
  if (useOfflineWrites() && !isNetworkOnline()) {
    return mirrorGet<T>(col, id);
  }
  try {
    const snap = await getDoc(doc(requireDb(), col, id));
    if (!snap.exists()) return null;
    const row = { id: snap.id, ...snap.data() } as T;
    mirrorUpsert(col, id, row as Record<string, unknown>);
    return row;
  } catch (err) {
    if (isRetryableNetworkError(err)) return mirrorGet<T>(col, id);
    throw err;
  }
}

export async function fbListWhere<T>(
  col: string,
  conditions: [string, WhereFilterOp, unknown][],
): Promise<T[]> {
  if (useOfflineWrites() && !isNetworkOnline()) {
    return mirrorListWhere<T>(col, conditions);
  }
  try {
    const db = requireDb();
    const q = query(collection(db, col), ...conditions.map(([f, op, v]) => where(f, op, v)));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
    mirrorHydrate(col, rows as { id: string }[]);
    return rows;
  } catch (err) {
    if (isRetryableNetworkError(err)) return mirrorListWhere<T>(col, conditions);
    throw err;
  }
}

export async function fbAll<T>(col: string): Promise<T[]> {
  if (useOfflineWrites() && !isNetworkOnline()) {
    return mirrorListWhere<T>(col, []);
  }
  try {
    const snap = await getDocs(collection(requireDb(), col));
    const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
    mirrorHydrate(col, rows as { id: string }[]);
    return rows;
  } catch (err) {
    if (isRetryableNetworkError(err)) return mirrorListWhere<T>(col, []);
    throw err;
  }
}

/** Crea un doc con id propio (o generado) + created_at/updated_at ISO. */
export async function fbCreate<T extends Record<string, unknown>>(
  col: string,
  data: T,
  id = genId(),
): Promise<Record<string, unknown>> {
  const t = nowIso();
  const payload = clean({ created_at: t, updated_at: t, ...data, id });

  if (useOfflineWrites() && !isNetworkOnline()) {
    mirrorUpsert(col, id, payload);
    enqueueOfflineOp({ kind: 'create', col, docId: id, data: payload });
    return payload;
  }

  try {
    await setDoc(doc(requireDb(), col, id), payload);
    mirrorUpsert(col, id, payload);
    return payload;
  } catch (err) {
    if (isRetryableNetworkError(err)) {
      mirrorUpsert(col, id, payload);
      enqueueOfflineOp({ kind: 'create', col, docId: id, data: payload });
      return payload;
    }
    throw err;
  }
}

export async function fbSet<T extends Record<string, unknown>>(
  col: string,
  id: string,
  data: T,
): Promise<void> {
  const payload = clean({ ...data, id });

  if (useOfflineWrites() && !isNetworkOnline()) {
    mirrorUpsert(col, id, payload);
    enqueueOfflineOp({ kind: 'set', col, docId: id, data: payload });
    return;
  }

  try {
    await setDoc(doc(requireDb(), col, id), payload);
    mirrorUpsert(col, id, payload);
  } catch (err) {
    if (isRetryableNetworkError(err)) {
      mirrorUpsert(col, id, payload);
      enqueueOfflineOp({ kind: 'set', col, docId: id, data: payload });
      return;
    }
    throw err;
  }
}

export async function fbUpdate<T extends Record<string, unknown>>(
  col: string,
  id: string,
  patch: T,
): Promise<void> {
  const payload = clean({ ...patch, updated_at: nowIso() });

  if (useOfflineWrites() && !isNetworkOnline()) {
    mirrorMerge(col, id, payload);
    enqueueOfflineOp({ kind: 'update', col, docId: id, patch: payload });
    return;
  }

  try {
    await updateDoc(
      doc(requireDb(), col, id),
      payload as unknown as UpdateData<Record<string, unknown>>,
    );
    mirrorMerge(col, id, payload);
  } catch (err) {
    if (isRetryableNetworkError(err)) {
      mirrorMerge(col, id, payload);
      enqueueOfflineOp({ kind: 'update', col, docId: id, patch: payload });
      return;
    }
    throw err;
  }
}

export async function fbDelete(col: string, id: string): Promise<void> {
  if (useOfflineWrites() && !isNetworkOnline()) {
    mirrorRemove(col, id);
    enqueueOfflineOp({ kind: 'delete', col, docId: id });
    return;
  }

  try {
    await deleteDoc(doc(requireDb(), col, id));
    mirrorRemove(col, id);
  } catch (err) {
    if (isRetryableNetworkError(err)) {
      mirrorRemove(col, id);
      enqueueOfflineOp({ kind: 'delete', col, docId: id });
      return;
    }
    throw err;
  }
}

export function sortByDesc<T>(rows: T[], field: keyof T): T[] {
  return [...rows].sort((a, b) => String(b[field] ?? '').localeCompare(String(a[field] ?? '')));
}
