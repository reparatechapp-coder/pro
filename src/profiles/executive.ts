import type { BusinessProfile, ProfileExecutive } from './types';

const ELECTRONICS: ProfileExecutive = {
  dashboardTitle: 'Panel ejecutivo',
  retainedCapitalLabel: 'Capital en taller',
  slaTitle: 'SLA por estado',
  techEfficiencyTitle: 'Eficiencia por técnico',
};

const VEHICLE: ProfileExecutive = {
  dashboardTitle: 'Panel del taller',
  retainedCapitalLabel: 'Valor en proceso',
  slaTitle: 'Tiempos límite por estado',
  techEfficiencyTitle: 'Carga por técnico',
};

const APPLIANCE: ProfileExecutive = {
  dashboardTitle: 'Panel ejecutivo',
  retainedCapitalLabel: 'Equipos en proceso ($)',
  slaTitle: 'SLA de servicio',
  techEfficiencyTitle: 'Rendimiento por técnico',
};

const WARRANTY: ProfileExecutive = {
  dashboardTitle: 'Panel de casos',
  retainedCapitalLabel: 'Casos abiertos (valor)',
  slaTitle: 'Plazos del caso',
  techEfficiencyTitle: 'Responsables',
};

const BY_PROFILE: Record<string, ProfileExecutive> = {
  electronicos: ELECTRONICS,
  'taller-vehiculos': VEHICLE,
  electrodomesticos: APPLIANCE,
  garantias: WARRANTY,
};

export function profileExecutive(profile: BusinessProfile): ProfileExecutive {
  return { ...(BY_PROFILE[profile.id] ?? ELECTRONICS), ...profile.executive };
}
