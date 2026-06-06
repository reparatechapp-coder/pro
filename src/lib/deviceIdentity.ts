import type { BusinessProfile } from '../profiles/types';
import type { RepairOrder } from '../types/database';
import type { ServiceOrder } from '../types/order';

export interface DeviceIdentity {
  imei?: string;
  serial?: string;
  plate?: string;
  vin?: string;
}

/** Claves de identidad del equipo según perfil (historial clínico). */
export function deviceIdentityFromServiceOrder(
  order: Pick<ServiceOrder, 'imei' | 'serial' | 'profileData'>,
  profile: BusinessProfile,
): DeviceIdentity {
  const pd = order.profileData ?? {};
  if (profile.id === 'taller-vehiculos') {
    return {
      plate: (pd.placa ?? pd.plate ?? '').trim() || undefined,
      vin: (pd.vin ?? '').trim() || undefined,
      serial: order.serial.trim() || undefined,
    };
  }
  const serial = order.serial.trim() || (pd.imei as string | undefined)?.trim();
  return {
    imei: order.imei.trim() || undefined,
    serial: serial || undefined,
  };
}

export function deviceIdentityFromRepairOrder(ro: RepairOrder, profile: BusinessProfile): DeviceIdentity {
  return deviceIdentityFromServiceOrder(
    {
      imei: ro.device_imei ?? '',
      serial: ro.device_serial ?? '',
      profileData: ro.profile_data ?? {},
    },
    profile,
  );
}

export function identityLabel(id: DeviceIdentity, profile: BusinessProfile): string {
  if (profile.id === 'taller-vehiculos') {
    const parts = [id.plate && `Placa ${id.plate}`, id.vin && `VIN ${id.vin}`].filter(Boolean);
    return parts.length ? parts.join(' · ') : 'Sin placa/VIN';
  }
  const parts = [id.imei && `IMEI ${id.imei}`, id.serial && `Serie ${id.serial}`].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'Sin IMEI/serie';
}

export function hasDeviceIdentity(id: DeviceIdentity, profile: BusinessProfile): boolean {
  if (profile.id === 'taller-vehiculos') {
    return Boolean(id.plate || id.vin || id.serial);
  }
  return Boolean(id.imei || id.serial);
}
