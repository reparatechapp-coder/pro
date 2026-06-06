import { useEffect, useState } from 'react';
import { isFirebaseConfigured } from '../../lib/firebase';
import { isNetworkOnline, subscribeNetworkStatus } from '../../lib/network';
import {
  flushOfflineQueue,
  getPendingSyncCount,
  subscribeOfflineQueue,
} from '../../services/offlineSync';

export function OfflineSyncBadge() {
  const [online, setOnline] = useState(isNetworkOnline());
  const [pending, setPending] = useState(getPendingSyncCount());
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const refresh = () => setPending(getPendingSyncCount());
    refresh();
    const unsubQ = subscribeOfflineQueue(refresh);
    const unsubN = subscribeNetworkStatus((o) => {
      setOnline(o);
      if (o) {
        setSyncing(true);
        void flushOfflineQueue().finally(() => {
          setSyncing(false);
          refresh();
        });
      }
    });
    return () => {
      unsubQ();
      unsubN();
    };
  }, []);

  if (!isFirebaseConfigured) return null;
  if (online && pending === 0) return null;

  const label = !online
    ? 'Sin conexión — los cambios se guardan localmente'
    : syncing
      ? 'Sincronizando…'
      : `${pending} cambio${pending === 1 ? '' : 's'} pendiente${pending === 1 ? '' : 's'}`;

  return (
    <button
      type="button"
      className={`rt-offline-badge ${online ? 'rt-offline-badge--pending' : 'rt-offline-badge--offline'}`}
      title={label}
      disabled={!online || syncing || pending === 0}
      onClick={() => {
        setSyncing(true);
        void flushOfflineQueue().finally(() => {
          setSyncing(false);
          setPending(getPendingSyncCount());
        });
      }}
    >
      <span className="rt-offline-badge__dot" aria-hidden="true" />
      <span className="rt-offline-badge__txt">{label}</span>
    </button>
  );
}
