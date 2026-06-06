/** F34 — estados de ciclo de vida del equipo (activo del cliente). */
export type AssetLifecycleStatus =
  | 'active'
  | 'in_service'
  | 'warranty'
  | 'retired'
  | 'disposed';

export const LIFECYCLE_LABELS: Record<AssetLifecycleStatus, string> = {
  active: 'En uso',
  in_service: 'En taller',
  warranty: 'En garantía',
  retired: 'Retirado',
  disposed: 'Desechado',
};

export type DeviceLifecycleInput = {
  lifecycle_status?: AssetLifecycleStatus;
  asset_tag?: string;
  warranty_until?: string | null;
  lifecycle_notes?: string;
};
