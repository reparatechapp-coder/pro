import { useEffect, useState } from 'react';
import type { BusinessProfile } from './types';
import { electronicosProfile } from './electronicos';
import { tallerVehiculosProfile } from './tallerVehiculos';
import { electrodomesticosProfile } from './electrodomesticos';
import { garantiasProfile } from './garantias';

export type { BusinessProfile, ProfileField, ProfileStatus, ProfilePhoto, ProfileComponent } from './types';

const ACTIVE_KEY = 'reparatech-active-profile';
const PROFILE_EVENT = 'reparatech-profile-changed';

/** Perfiles deshabilitados: no aparecen en registro, demo ni cuentas nuevas. */
export const DISABLED_PROFILE_IDS = new Set<string>(['garantias']);

const ALL_PROFILES: BusinessProfile[] = [
  electronicosProfile,
  tallerVehiculosProfile,
  electrodomesticosProfile,
  garantiasProfile,
];

/**
 * Sectores activos (3). Cada cuenta opera en UNO solo,
 * elegido al registrar el taller (ver AuthContext / LoginPage).
 */
export const PROFILES: BusinessProfile[] = ALL_PROFILES.filter(
  (p) => !DISABLED_PROFILE_IDS.has(p.id),
);

export const DEFAULT_PROFILE_ID = electronicosProfile.id;

/** Iconos PNG del login (demo / registro). */
export const LOGIN_SECTOR_ICON_SRC: Record<string, string> = {
  electronicos: 'icons/login-sectors/electronicos.png?v=20260604b',
  'taller-vehiculos': 'icons/login-sectors/taller-vehiculos.png?v=20260604b',
  electrodomesticos: 'icons/login-sectors/electrodomesticos.png?v=20260604b',
};

export function getLoginSectorIconSrc(profileId: string): string | null {
  return LOGIN_SECTOR_ICON_SRC[profileId] ?? null;
}

export function getProfile(id: string | null | undefined): BusinessProfile {
  if (!id || DISABLED_PROFILE_IDS.has(id)) return electronicosProfile;
  return ALL_PROFILES.find((p) => p.id === id) ?? electronicosProfile;
}

/** ¿Es un id de sector válido para registro / demo? */
export function isValidProfileId(id: string | null | undefined): boolean {
  return !!id && PROFILES.some((p) => p.id === id);
}

export function getActiveProfileId(): string {
  try {
    return localStorage.getItem(ACTIVE_KEY) || DEFAULT_PROFILE_ID;
  } catch {
    return DEFAULT_PROFILE_ID;
  }
}

export function setActiveProfileId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_KEY, id);
    window.dispatchEvent(new CustomEvent(PROFILE_EVENT, { detail: id }));
  } catch {
    /* ignore */
  }
}

export function getActiveProfile(): BusinessProfile {
  return getProfile(getActiveProfileId());
}

/** Hook reactivo: re-renderiza al cambiar el perfil activo. */
export function useActiveProfile(): BusinessProfile {
  const [id, setId] = useState<string>(getActiveProfileId);
  useEffect(() => {
    const onChange = () => setId(getActiveProfileId());
    window.addEventListener(PROFILE_EVENT, onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener(PROFILE_EVENT, onChange);
      window.removeEventListener('storage', onChange);
    };
  }, []);
  return getProfile(id);
}

/** Etiqueta del estado según el perfil (vista taller). */
export function statusLabel(profile: BusinessProfile, statusId: string): string {
  return profile.statusFlow.find((s) => s.id === statusId)?.label ?? statusId;
}

/** Busca la etiqueta de un componente en todos los perfiles (para el portal). */
export function lookupComponentLabel(id: string): string {
  for (const p of ALL_PROFILES) {
    const c = p.components.find((x) => x.id === id);
    if (c) return c.label;
    for (const v of p.variants ?? []) {
      const vc = v.components?.find((x) => x.id === id);
      if (vc) return vc.label;
    }
  }
  return id;
}

/** Etiqueta + clases del estado para el portal del cliente. */
export function clientStatus(
  profile: BusinessProfile,
  statusId: string,
): { label: string; cls: string } {
  const s = profile.statusFlow.find((x) => x.id === statusId);
  if (!s) return { label: statusId, cls: 'bg-slate-100 text-slate-700' };
  return { label: s.clientLabel ?? s.label, cls: s.cls };
}
