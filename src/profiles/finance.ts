import type { BusinessProfile, ProfileFinance } from './types';

const DEFAULT_METHODS: ProfileFinance['paymentMethods'] = [
  { id: 'efectivo', label: 'Efectivo' },
  { id: 'nequi', label: 'Nequi' },
  { id: 'daviplata', label: 'Daviplata' },
  { id: 'transferencia', label: 'Transferencia' },
  { id: 'tarjeta', label: 'Tarjeta' },
];

const ELECTRONICS_FINANCE: ProfileFinance = {
  posTitle: 'Cobro de reparación',
  partsLabel: 'Repuesto',
  laborLabel: 'Mano de obra',
  collectLabel: 'Registrar cobro',
  showLiveMargin: true,
  paymentMethods: DEFAULT_METHODS,
  defaultCommissionPercent: 15,
};

const VEHICLE_FINANCE: ProfileFinance = {
  posTitle: 'Cobro del servicio',
  partsLabel: 'Refacción / repuesto',
  laborLabel: 'Mano de obra',
  collectLabel: 'Registrar cobro',
  showLiveMargin: true,
  paymentMethods: DEFAULT_METHODS,
  defaultCommissionPercent: 12,
};

const APPLIANCE_FINANCE: ProfileFinance = {
  posTitle: 'Cobro del servicio',
  partsLabel: 'Repuesto / pieza',
  laborLabel: 'Mano de obra / visita',
  collectLabel: 'Registrar cobro',
  showLiveMargin: true,
  paymentMethods: DEFAULT_METHODS,
  defaultCommissionPercent: 10,
};

const WARRANTY_FINANCE: ProfileFinance = {
  posTitle: 'Resolución del caso',
  partsLabel: 'Concepto',
  laborLabel: 'Gasto / ajuste',
  collectLabel: 'Registrar movimiento',
  showLiveMargin: false,
  paymentMethods: [
    { id: 'efectivo', label: 'Efectivo' },
    { id: 'transferencia', label: 'Reembolso transferencia' },
    { id: 'nequi', label: 'Nequi' },
  ],
  defaultCommissionPercent: 0,
};

const BY_PROFILE: Record<string, ProfileFinance> = {
  electronicos: ELECTRONICS_FINANCE,
  'taller-vehiculos': VEHICLE_FINANCE,
  electrodomesticos: APPLIANCE_FINANCE,
  garantias: WARRANTY_FINANCE,
};

const GENERIC: ProfileFinance = {
  posTitle: 'Cobro',
  partsLabel: 'Repuesto',
  laborLabel: 'Mano de obra',
  collectLabel: 'Registrar cobro',
  showLiveMargin: true,
  paymentMethods: DEFAULT_METHODS,
  defaultCommissionPercent: 10,
};

/** Finanzas del perfil activo (merge declarado + defaults por sector). */
export function profileFinance(profile: BusinessProfile): ProfileFinance {
  return { ...(BY_PROFILE[profile.id] ?? GENERIC), ...profile.finance };
}
