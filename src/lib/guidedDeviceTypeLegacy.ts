import type { RepairOrder } from '../types/database';
import type { ServiceOrder } from '../types/order';

export type GuidedDeviceType = 'celular' | 'computador' | 'consola';

export function resolveGuidedDeviceType(
  order: Pick<ServiceOrder, 'deviceType' | 'profileData'>,
): GuidedDeviceType {
  const cat = String(order.profileData?.category ?? '').toLowerCase();
  if (/consola|playstation|xbox|nintendo|switch/i.test(cat)) return 'consola';
  if (
    order.deviceType === 'pc' ||
    /computador|portátil|portatil|laptop|notebook|macbook|imac|pc/i.test(cat)
  ) {
    return 'computador';
  }
  return 'celular';
}

export function resolveGuidedDeviceTypeFromOrder(
  ro: Pick<RepairOrder, 'device_type' | 'profile_data'>,
): GuidedDeviceType {
  return resolveGuidedDeviceType({
    deviceType: (ro.device_type as ServiceOrder['deviceType']) || 'celular',
    profileData: ro.profile_data ?? {},
  });
}

export function guidedDeviceTypeLabel(type: GuidedDeviceType): string {
  const map: Record<GuidedDeviceType, string> = {
    celular: 'Celular / tablet',
    computador: 'Computador',
    consola: 'Consola',
  };
  return map[type];
}
