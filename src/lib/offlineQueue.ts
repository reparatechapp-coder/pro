const QUEUE_KEY = 'reparatech-offline-queue';
const QUEUE_EVENT = 'reparatech-queue-change';

export type OfflineQueueOp =
  | {
      id: string;
      createdAt: string;
      kind: 'create';
      col: string;
      docId: string;
      data: Record<string, unknown>;
    }
  | {
      id: string;
      createdAt: string;
      kind: 'update';
      col: string;
      docId: string;
      patch: Record<string, unknown>;
    }
  | {
      id: string;
      createdAt: string;
      kind: 'set';
      col: string;
      docId: string;
      data: Record<string, unknown>;
    }
  | { id: string; createdAt: string; kind: 'delete'; col: string; docId: string };

function load(): OfflineQueueOp[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (raw) return JSON.parse(raw) as OfflineQueueOp[];
  } catch {
    /* ignore */
  }
  return [];
}

function save(ops: OfflineQueueOp[]): void {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(ops));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(QUEUE_EVENT));
  }
}

function notify(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(QUEUE_EVENT));
  }
}

export function getOfflineQueue(): OfflineQueueOp[] {
  return load();
}

export function getPendingSyncCount(): number {
  return load().length;
}

export type OfflineQueueOpInput =
  | { kind: 'create'; col: string; docId: string; data: Record<string, unknown> }
  | { kind: 'update'; col: string; docId: string; patch: Record<string, unknown> }
  | { kind: 'set'; col: string; docId: string; data: Record<string, unknown> }
  | { kind: 'delete'; col: string; docId: string };

export function enqueueOfflineOp(op: OfflineQueueOpInput): OfflineQueueOp {
  const entry = {
    ...op,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  } as OfflineQueueOp;
  save([...load(), entry]);
  return entry;
}

export function removeOfflineOp(id: string): void {
  save(load().filter((o) => o.id !== id));
}

export function clearOfflineQueue(): void {
  save([]);
}

export function subscribeOfflineQueue(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const handler = () => onChange();
  window.addEventListener(QUEUE_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(QUEUE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

export function mergeQueuedUpdates(
  col: string,
  docId: string,
  ops: OfflineQueueOp[],
): OfflineQueueOp[] {
  const related = ops.filter((o) => o.col === col && o.docId === docId);
  if (related.length <= 1) return ops;
  const mergedPatch: Record<string, unknown> = {};
  const keep: OfflineQueueOp[] = [];
  let lastCreate: OfflineQueueOp | null = null;

  for (const op of ops) {
    if (op.col !== col || op.docId !== docId) {
      keep.push(op);
      continue;
    }
    if (op.kind === 'update') Object.assign(mergedPatch, op.patch);
    else if (op.kind === 'create') lastCreate = op;
    else if (op.kind === 'set') lastCreate = op;
    else keep.push(op);
  }

  const compact: OfflineQueueOp[] = [...keep];
  if (lastCreate) compact.push(lastCreate);
  else if (Object.keys(mergedPatch).length) {
    compact.push({
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      kind: 'update',
      col,
      docId,
      patch: mergedPatch,
    });
  }
  return compact;
}

export function compactOfflineQueue(): void {
  const ops = load();
  const byDoc = new Map<string, OfflineQueueOp[]>();
  for (const op of ops) {
    const k = `${op.col}:${op.docId}`;
    if (!byDoc.has(k)) byDoc.set(k, []);
    byDoc.get(k)!.push(op);
  }
  let next = ops;
  for (const [key, group] of byDoc) {
    if (group.length <= 1) continue;
    const [col, docId] = key.split(':');
    next = mergeQueuedUpdates(col, docId, next);
  }
  if (next.length !== ops.length) save(next);
  else notify();
}
