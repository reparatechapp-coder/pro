import type { Profile, TeamInvite, UserRole } from '../types/database';
import { fbCreate, fbGet, fbListWhere, fbUpdate, genId, nowIso } from '../lib/firestore';
import { ROLE_LIMITS, normalizeRole } from '../lib/permissions';
import { isFirestoreActive } from '../lib/firebase';

const INVITES = 'team_invites';
const PROFILES = 'profiles';

function normEmail(email: string): string {
  return email.trim().toLowerCase();
}

function genInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 8; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function loadLocalProfiles(orgId: string): Profile[] {
  try {
    const raw = localStorage.getItem('reparatech-local-db');
    if (!raw) return [];
    const db = JSON.parse(raw) as { profiles?: Profile[] };
    return (db.profiles ?? []).filter((p) => p.organization_id === orgId);
  } catch {
    return [];
  }
}

function loadLocalInvites(orgId: string): TeamInvite[] {
  try {
    const raw = localStorage.getItem('reparatech-team-invites');
    if (!raw) return [];
    const all = JSON.parse(raw) as TeamInvite[];
    return all.filter((i) => i.organization_id === orgId);
  } catch {
    return [];
  }
}

function saveLocalInvites(all: TeamInvite[]): void {
  localStorage.setItem('reparatech-team-invites', JSON.stringify(all));
}

export interface RoleCounts {
  owner: number;
  admin: number;
  worker: number;
}

export function countRoles(members: Profile[], invites: TeamInvite[]): RoleCounts {
  const counts: RoleCounts = { owner: 0, admin: 0, worker: 0 };
  for (const m of members) {
    const r = normalizeRole(m.role);
    counts[r] += 1;
  }
  for (const inv of invites) {
    if (inv.status !== 'pending') continue;
    counts[inv.role] += 1;
  }
  return counts;
}

export function canInviteRole(counts: RoleCounts, role: Exclude<UserRole, 'owner'>): boolean {
  return counts[role] < ROLE_LIMITS[role];
}

export async function listOrgMembers(orgId: string): Promise<Profile[]> {
  if (isFirestoreActive()) {
    return fbListWhere<Profile>(PROFILES, [['organization_id', '==', orgId]]);
  }
  return loadLocalProfiles(orgId);
}

export async function listOrgInvites(orgId: string): Promise<TeamInvite[]> {
  if (isFirestoreActive()) {
    return fbListWhere<TeamInvite>(INVITES, [
      ['organization_id', '==', orgId],
      ['status', '==', 'pending'],
    ]);
  }
  return loadLocalInvites(orgId).filter((i) => i.status === 'pending');
}

export async function createTeamInvite(input: {
  orgId: string;
  ownerUid: string;
  email: string;
  name: string;
  role: Exclude<UserRole, 'owner'>;
}): Promise<TeamInvite> {
  const email = normEmail(input.email);
  const name = input.name.trim();
  if (!email || !name) throw new Error('Correo y nombre son obligatorios');

  const members = await listOrgMembers(input.orgId);
  const invites = await listOrgInvites(input.orgId);
  const counts = countRoles(members, invites);

  if (!canInviteRole(counts, input.role)) {
    const max = ROLE_LIMITS[input.role];
    const label = input.role === 'admin' ? 'administrador' : 'trabajador';
    throw new Error(`Ya alcanzaste el máximo de ${max} ${label}${max === 1 ? '' : 'es'} por cuenta`);
  }

  if (members.some((m) => normEmail(m.email) === email)) {
    throw new Error('Ese correo ya pertenece a tu taller');
  }
  if (invites.some((i) => normEmail(i.email) === email)) {
    throw new Error('Ya hay una invitación pendiente para ese correo');
  }

  const row: Omit<TeamInvite, 'id'> = {
    organization_id: input.orgId,
    email,
    name,
    role: input.role,
    status: 'pending',
    invite_code: genInviteCode(),
    created_by_uid: input.ownerUid,
    created_at: nowIso(),
  };

  if (isFirestoreActive()) {
    return (await fbCreate(INVITES, row)) as unknown as TeamInvite;
  }

  const invite: TeamInvite = { id: genId(), ...row };
  const stored = JSON.parse(localStorage.getItem('reparatech-team-invites') || '[]') as TeamInvite[];
  stored.push(invite);
  saveLocalInvites(stored);
  return invite;
}

export async function revokeTeamInvite(inviteId: string): Promise<void> {
  if (isFirestoreActive()) {
    await fbUpdate(INVITES, inviteId, { status: 'revoked' });
    return;
  }
  const stored = JSON.parse(localStorage.getItem('reparatech-team-invites') || '[]') as TeamInvite[];
  saveLocalInvites(stored.map((i) => (i.id === inviteId ? { ...i, status: 'revoked' as const } : i)));
}

export async function findPendingInviteByEmail(email: string): Promise<TeamInvite | null> {
  const e = normEmail(email);
  if (isFirestoreActive()) {
    const rows = await fbListWhere<TeamInvite>(INVITES, [
      ['email', '==', e],
      ['status', '==', 'pending'],
    ]);
    return rows[0] ?? null;
  }
  const stored = JSON.parse(localStorage.getItem('reparatech-team-invites') || '[]') as TeamInvite[];
  return stored.find((i) => normEmail(i.email) === e && i.status === 'pending') ?? null;
}

export async function findPendingInviteByCode(code: string): Promise<TeamInvite | null> {
  const c = code.trim().toUpperCase();
  if (!c) return null;
  if (isFirestoreActive()) {
    const rows = await fbListWhere<TeamInvite>(INVITES, [
      ['invite_code', '==', c],
      ['status', '==', 'pending'],
    ]);
    return rows[0] ?? null;
  }
  const stored = JSON.parse(localStorage.getItem('reparatech-team-invites') || '[]') as TeamInvite[];
  return stored.find((i) => i.invite_code === c && i.status === 'pending') ?? null;
}

/** Crea perfil del invitado y marca la invitación como aceptada. */
export async function acceptTeamInvite(
  uid: string,
  email: string,
  displayName: string,
  invite: TeamInvite,
): Promise<Profile> {
  if (normEmail(email) !== normEmail(invite.email)) {
    throw new Error('El correo no coincide con la invitación');
  }

  const existing = await fbGet<Profile>(PROFILES, uid);
  if (existing) return existing;

  const prof = (await fbCreate(
    PROFILES,
    {
      organization_id: invite.organization_id,
      name: displayName.trim() || invite.name,
      email: normEmail(email),
      role: invite.role,
    },
    uid,
  )) as unknown as Profile;

  if (isFirestoreActive()) {
    await fbUpdate(INVITES, invite.id, {
      status: 'accepted',
      accepted_uid: uid,
      accepted_at: nowIso(),
    });
  } else {
    const stored = JSON.parse(localStorage.getItem('reparatech-team-invites') || '[]') as TeamInvite[];
    saveLocalInvites(
      stored.map((i) =>
        i.id === invite.id
          ? { ...i, status: 'accepted' as const, accepted_uid: uid, accepted_at: nowIso() }
          : i,
      ),
    );
    const raw = localStorage.getItem('reparatech-local-db');
    if (raw) {
      const db = JSON.parse(raw) as { profiles: Profile[] };
      db.profiles.push(prof);
      localStorage.setItem('reparatech-local-db', JSON.stringify(db));
    }
  }

  return prof;
}
