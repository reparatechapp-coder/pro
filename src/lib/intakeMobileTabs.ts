import type { BusinessProfile } from '../profiles/types';
import type { ServiceOrder } from '../types/order';

export type IntakeMobileTabId = 1 | 2 | 3 | 4 | 5;

export const INTAKE_TAB_MAX = 5 as const;

export interface IntakeMobileTabDef {
  id: IntakeMobileTabId;
  label: string;
  shortLabel: string;
  icon: string;
}

function cap(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Pestañas móviles de Nueva orden — etiquetas según perfil/sector. */
export function intakeMobileTabs(profile: BusinessProfile): IntakeMobileTabDef[] {
  const asset = cap(profile.assetNoun);
  return [
    { id: 1, label: 'Cliente', shortLabel: 'Cliente', icon: '👤' },
    { id: 2, label: asset, shortLabel: asset, icon: profile.icon },
    { id: 3, label: 'Falla', shortLabel: 'Falla', icon: '🔧' },
    { id: 4, label: 'Recepción blindada', shortLabel: 'Blindada', icon: '🛡️' },
    { id: 5, label: 'Cobros y presupuesto', shortLabel: 'Cobros', icon: '💰' },
  ];
}

/** Validación obligatoria para avanzar desde la pestaña `tab`. */
export function validateIntakeTab(
  tab: IntakeMobileTabId,
  order: ServiceOrder,
  profile: BusinessProfile,
): string | null {
  switch (tab) {
    case 1:
      if (!order.clientName.trim()) return 'Ingresa el nombre del cliente';
      if (!order.phone.trim()) return 'Ingresa el teléfono / WhatsApp';
      return null;
    case 2:
      if (!order.brand.trim() && !order.model.trim()) {
        return `Indica marca o modelo del ${profile.assetNoun}`;
      }
      return null;
    case 3:
      if (!order.declaredFault.trim()) return 'Describe la falla declarada por el cliente';
      return null;
    default:
      return null;
  }
}

export function canOpenIntakeTab(
  target: IntakeMobileTabId,
  order: ServiceOrder,
  profile: BusinessProfile,
): boolean {
  for (let i = 1; i < target; i++) {
    if (validateIntakeTab(i as IntakeMobileTabId, order, profile)) return false;
  }
  return true;
}

export function intakeTabCompletion(
  order: ServiceOrder,
  profile: BusinessProfile,
): Partial<Record<IntakeMobileTabId, boolean>> {
  return {
    1: !validateIntakeTab(1, order, profile),
    2: !validateIntakeTab(2, order, profile),
    3: !validateIntakeTab(3, order, profile),
    4: Boolean(order.pattern.trim() || order.pin.trim()),
    5: order.budget > 0 || Boolean(order.budgetSignatureDataUrl),
  };
}
