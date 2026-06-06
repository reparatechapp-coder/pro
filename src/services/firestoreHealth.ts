import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { getDb, isFirestoreActive } from '../lib/firebase';

export type FirestoreHealthStatus = 'idle' | 'ok' | 'permission-denied' | 'error';

/** Prueba lectura mínima en Firestore (misma consulta que Clientes). */
export async function probeFirestoreOrgAccess(orgId: string): Promise<FirestoreHealthStatus> {
  if (!isFirestoreActive() || !orgId) return 'idle';
  const db = getDb();
  if (!db) return 'error';

  try {
    const q = query(
      collection(db, 'customers'),
      where('organization_id', '==', orgId),
      limit(1),
    );
    await getDocs(q);
    return 'ok';
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code: string }).code)
        : '';
    if (code === 'permission-denied') return 'permission-denied';
    return 'error';
  }
}
