import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  deleteUser,
  type User,
} from 'firebase/auth';
import { getFbAuth, isFirestoreActive } from '../lib/firebase';
import { fbDelete, fbListWhere } from '../lib/firestore';
import { clearLocalSession } from '../lib/localDb';
import type { Profile, RepairOrder } from '../types/database';

const ORG_SCOPED_COLLECTIONS = [
  'customers',
  'devices',
  'repair_orders',
  'order_events',
  'order_notes',
  'reception_checklists',
  'order_photos',
  'signatures',
  'order_payments',
  'cash_sessions',
  'cash_movements',
  'order_tasks',
  'inventory_sections',
  'inventory_parts',
  'order_part_requests',
  'workshop_branches',
  'corporate_accounts',
  'maintenance_contracts',
  'part_rmas',
  'purchase_orders',
  'purchase_order_lines',
  'knowledge_articles',
  'b2b_portals',
  'team_invites',
] as const;

async function reauthUser(user: User, password: string): Promise<void> {
  if (!user.email) throw new Error('La cuenta no tiene correo para verificar.');
  const cred = EmailAuthProvider.credential(user.email, password);
  await reauthenticateWithCredential(user, cred);
}

async function deleteCollectionForOrg(col: string, orgId: string): Promise<number> {
  const rows = await fbListWhere<{ id: string }>(col, [['organization_id', '==', orgId]]);
  for (const row of rows) {
    await fbDelete(col, row.id);
  }
  return rows.length;
}

async function revokeOrgShareTokens(orgId: string): Promise<void> {
  const orders = await fbListWhere<RepairOrder>('repair_orders', [['organization_id', '==', orgId]]);
  for (const o of orders) {
    if (o.share_token) {
      await fbDelete('shares', o.share_token).catch(() => undefined);
    }
  }
}

async function deleteOrgProfiles(orgId: string): Promise<void> {
  const profiles = await fbListWhere<Profile>('profiles', [['organization_id', '==', orgId]]);
  for (const p of profiles) {
    await fbDelete('profiles', p.id);
  }
}

/** Dueño elimina el taller completo + su cuenta Auth. */
export async function deleteOwnerAccount(opts: {
  uid: string;
  orgId: string;
  password: string;
}): Promise<{ deletedDocs: number }> {
  const auth = getFbAuth();
  const user = auth?.currentUser;
  if (!user || user.uid !== opts.uid) throw new Error('Sesión inválida.');

  if (!isFirestoreActive()) {
    clearLocalSession();
    localStorage.removeItem('reparatech-local-db');
    await deleteUser(user);
    return { deletedDocs: 0 };
  }

  await reauthUser(user, opts.password);

  await revokeOrgShareTokens(opts.orgId);

  let deletedDocs = 0;
  for (const col of ORG_SCOPED_COLLECTIONS) {
    deletedDocs += await deleteCollectionForOrg(col, opts.orgId);
  }

  await deleteOrgProfiles(opts.orgId);
  await fbDelete('organizations', opts.orgId);
  await deleteUser(user);

  return { deletedDocs };
}

/** Admin/worker abandona el taller — solo su perfil y cuenta Auth. */
export async function deleteMemberAccount(opts: { uid: string; password: string }): Promise<void> {
  const auth = getFbAuth();
  const user = auth?.currentUser;
  if (!user || user.uid !== opts.uid) throw new Error('Sesión inválida.');

  if (!isFirestoreActive()) {
    clearLocalSession();
    await deleteUser(user);
    return;
  }

  await reauthUser(user, opts.password);
  await fbDelete('profiles', opts.uid);
  await deleteUser(user);
}
