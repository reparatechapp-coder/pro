import { isFirestoreActive } from '../lib/firebase';
import { getCustomer } from './customers';
import { getCorporateAccount, refreshB2bPortalSnapshot } from './corporateAccounts';

const DEBOUNCE_MS = 900;
const pending = new Map<string, ReturnType<typeof setTimeout>>();

/**
 * Tras cambios en órdenes de un cliente con empresa B2B, republica el snapshot público.
 * No lanza error al caller (no debe bloquear recepción / estados).
 */
export async function syncB2bPortalAfterOrderChange(
  organizationId: string,
  customerId: string,
): Promise<void> {
  if (!isFirestoreActive() || !customerId) return;
  try {
    const customer = await getCustomer(customerId);
    const corpId = customer?.corporate_account_id;
    if (!corpId) return;
    const account = await getCorporateAccount(corpId);
    if (!account || account.organization_id !== organizationId) return;
    await refreshB2bPortalSnapshot(account);
  } catch {
    /* snapshot opcional; el taller puede forzar desde Empresas B2B */
  }
}

/** Agrupa varios cambios seguidos (estados, cobros) en una sola escritura al portal. */
export function scheduleB2bPortalSync(organizationId: string, customerId: string): void {
  if (!isFirestoreActive() || !customerId) return;
  const key = `${organizationId}:${customerId}`;
  const prev = pending.get(key);
  if (prev) clearTimeout(prev);
  pending.set(
    key,
    setTimeout(() => {
      pending.delete(key);
      void syncB2bPortalAfterOrderChange(organizationId, customerId);
    }, DEBOUNCE_MS),
  );
}
