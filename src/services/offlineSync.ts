import { isFirestoreActive } from '../lib/firebase';
import {
  fbCreateRaw,
  fbDeleteRaw,
  fbSetRaw,
  fbUpdateRaw,
} from '../lib/firestore';
import { isNetworkOnline, isRetryableNetworkError } from '../lib/network';
import {
  clearOfflineQueue,
  compactOfflineQueue,
  getOfflineQueue,
  getPendingSyncCount,
  removeOfflineOp,
  subscribeOfflineQueue,
} from '../lib/offlineQueue';
import { subscribeNetworkStatus } from '../lib/network';

export { getPendingSyncCount, subscribeOfflineQueue };

export interface FlushResult {
  synced: number;
  failed: number;
  remaining: number;
}

/** Reintenta enviar la cola a Firestore (F35). */
export async function flushOfflineQueue(): Promise<FlushResult> {
  if (!isFirestoreActive() || !isNetworkOnline()) {
    return { synced: 0, failed: 0, remaining: getPendingSyncCount() };
  }

  compactOfflineQueue();
  const ops = getOfflineQueue();
  let synced = 0;
  let failed = 0;

  for (const op of ops) {
    try {
      if (op.kind === 'create') {
        await fbCreateRaw(op.col, op.data, op.docId);
      } else if (op.kind === 'update') {
        await fbUpdateRaw(op.col, op.docId, op.patch);
      } else if (op.kind === 'set') {
        await fbSetRaw(op.col, op.docId, op.data);
      } else if (op.kind === 'delete') {
        await fbDeleteRaw(op.col, op.docId);
      }
      removeOfflineOp(op.id);
      synced++;
    } catch (err) {
      if (isRetryableNetworkError(err)) {
        failed++;
        break;
      }
      console.warn('[offline-sync] op descartada', op, err);
      removeOfflineOp(op.id);
    }
  }

  return { synced, failed, remaining: getPendingSyncCount() };
}

export function startOfflineSyncLoop(): () => void {
  if (!isFirestoreActive()) return () => undefined;

  const run = () => {
    void flushOfflineQueue();
  };

  run();
  const unsubNet = subscribeNetworkStatus((online) => {
    if (online) run();
  });
  const interval = window.setInterval(() => {
    if (isNetworkOnline() && getPendingSyncCount() > 0) run();
  }, 45_000);

  return () => {
    unsubNet();
    window.clearInterval(interval);
  };
}

export function resetOfflineSyncForSignOut(): void {
  clearOfflineQueue();
}
