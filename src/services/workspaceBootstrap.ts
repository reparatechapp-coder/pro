import { isValidProfileId, DEFAULT_PROFILE_ID } from '../profiles';
import { fbCreate, fbGet, fbListWhere, fbUpdate } from '../lib/firestore';
import { ensureDefaultBranch } from './branches';
import type { Organization, Profile } from '../types/database';

/** Crea o repara taller + perfil en Firestore (cuenta real en la nube). */
export async function ensureCloudWorkspace(
  userId: string,
  email: string,
  opts?: { name?: string; orgName?: string; sector?: string },
): Promise<{ profile: Profile; organization: Organization }> {
  const displayName = opts?.name?.trim() || email.split('@')[0] || 'Usuario';
  const sector = isValidProfileId(opts?.sector) ? opts!.sector : DEFAULT_PROFILE_ID;

  let profile = await fbGet<Profile>('profiles', userId);

  let organization: Organization | null = null;

  if (profile?.organization_id) {
    organization = await fbGet<Organization>('organizations', profile.organization_id);
  }

  if (!organization) {
    const owned = await fbListWhere<Organization>('organizations', [
      ['created_by_uid', '==', userId],
    ]);
    organization = owned[0] ?? null;
  }

  if (!organization) {
    organization = (await fbCreate('organizations', {
      name: opts?.orgName?.trim() || `${displayName} — taller`,
      plan: 'pro',
      sector,
      created_by_uid: userId,
    })) as unknown as Organization;
  }

  if (!profile) {
    profile = (await fbCreate(
      'profiles',
      {
        organization_id: organization.id,
        name: displayName,
        email,
        role: 'owner',
      },
      userId,
    )) as unknown as Profile;
  } else if (profile.organization_id !== organization.id) {
    await fbUpdate('profiles', userId, { organization_id: organization.id });
    profile = { ...profile, organization_id: organization.id };
  }

  await ensureDefaultBranch(organization.id);
  return { profile, organization };
}
