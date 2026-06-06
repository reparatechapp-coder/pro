import { useEffect, useState } from 'react';
import { isFirebaseConfigured } from '../../lib/firebase';
import { isNetworkOnline, subscribeNetworkStatus } from '../../lib/network';
import {
  flushOfflineQueue,
  getPendingSyncCount,
  subscribeOfflineQueue,
} from '../../services/offlineSync';

export function SystemStatus() {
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

  if (!online) {
    return (
      <div className="cc-status cc-status--offline" title="Sin conexión">
        <span className="cc-status__dot" aria-hidden="true" />
        <span className="cc-status__lbl">Offline</span>
      </div>
    );
  }

  if (isFirebaseConfigured && pending > 0) {
    const label = syncing ? 'Sincronizando…' : `${pending} pendiente${pending === 1 ? '' : 's'}`;
    return (
      <button
        type="button"
        className="cc-status cc-status--sync"
        title={label}
        disabled={syncing}
        onClick={() => {
          setSyncing(true);
          void flushOfflineQueue().finally(() => {
            setSyncing(false);
            setPending(getPendingSyncCount());
          });
        }}
      >
        <span className="cc-status__dot" aria-hidden="true" />
        <span className="cc-status__lbl">{label}</span>
      </button>
    );
  }

  return (
    <div className="cc-status cc-status--online" title="Sistema en línea">
      <span className="cc-status__dot" aria-hidden="true" />
      <span className="cc-status__lbl">Online</span>
    </div>
  );
}
