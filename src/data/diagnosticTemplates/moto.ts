import type { ServiceOrder } from '../../types/order';
import type { RepairOrder } from '../../types/database';
import {
  buildFindingLabels,
  type DiagnosticTemplate,
  type DiagnosticTemplatePack,
  type GuidedFindingOption,
} from './types';

export type MotoContextKey = 'default';

const MOTO_DIAG_CHECKS = [
  'Prueba de batería (voltaje)',
  'Carga alternador / estator',
  'Estado bujía / encendido',
  'Compresión cilindro (referencia)',
  'Suministro combustible',
  'Sistema encendido (CDI / bobina)',
  'Prueba de manejo (referencia)',
];

const F_BATERIA: GuidedFindingOption = { id: 'moto_bateria', label: 'Batería descargada / dañada' };
const F_BUJIA: GuidedFindingOption = { id: 'moto_bujia', label: 'Bujía desgastada / falla encendido' };
const F_REGULADOR: GuidedFindingOption = { id: 'moto_regulador', label: 'Regulador de voltaje' };
const F_ESTATOR: GuidedFindingOption = { id: 'moto_estator', label: 'Estator / bobina de carga' };
const F_CDI: GuidedFindingOption = { id: 'moto_cdi', label: 'CDI / módulo encendido' };
const F_BOMBA: GuidedFindingOption = { id: 'moto_bomba', label: 'Bomba de combustible' };
const F_KIT: GuidedFindingOption = { id: 'moto_kit_arrastre', label: 'Kit de arrastre desgastado' };
const F_INYECTOR: GuidedFindingOption = { id: 'moto_inyector', label: 'Inyector / carburador' };
const F_OTRO: GuidedFindingOption = { id: 'moto_otro', label: 'Otro hallazgo' };

const FINDINGS_ARRANQUE: GuidedFindingOption[] = [
  F_BATERIA,
  F_BUJIA,
  F_CDI,
  F_ESTATOR,
  F_REGULADOR,
  F_BOMBA,
  F_OTRO,
];

const FINDINGS_ELECTRICO: GuidedFindingOption[] = [
  F_BATERIA,
  F_REGULADOR,
  F_ESTATOR,
  F_CDI,
  F_OTRO,
];

const FINDINGS_MOTOR: GuidedFindingOption[] = [
  F_BUJIA,
  F_BOMBA,
  F_INYECTOR,
  F_KIT,
  F_OTRO,
];

const ALL_CTX: MotoContextKey[] = ['default'];

const QUICK_TEMPLATES: DiagnosticTemplate[] = [
  {
    symptom: 'moto_tpl_aceite',
    label: 'Cambio aceite',
    icon: '🛢️',
    contextKeys: ALL_CTX,
    checks: [],
    findings: [F_OTRO],
    defaultBudget: 60_000,
  },
  {
    symptom: 'moto_tpl_kit_arrastre',
    label: 'Kit arrastre',
    icon: '⛓️',
    contextKeys: ALL_CTX,
    checks: [],
    findings: [F_KIT, F_OTRO],
    defaultBudget: 180_000,
  },
  {
    symptom: 'moto_tpl_frenos',
    label: 'Pastillas freno',
    icon: '🛑',
    contextKeys: ALL_CTX,
    checks: [],
    findings: [F_OTRO],
    defaultBudget: 90_000,
  },
  {
    symptom: 'moto_tpl_bateria',
    label: 'Batería',
    icon: '🔋',
    contextKeys: ALL_CTX,
    checks: [],
    findings: [F_BATERIA, F_REGULADOR, F_OTRO],
    defaultBudget: 120_000,
  },
  {
    symptom: 'moto_tpl_carburador',
    label: 'Servicio carburador',
    icon: '⚙️',
    contextKeys: ALL_CTX,
    checks: [],
    findings: [F_INYECTOR, F_BUJIA, F_OTRO],
    defaultBudget: 110_000,
  },
  {
    symptom: 'moto_tpl_inyeccion',
    label: 'Servicio inyección',
    icon: '💉',
    contextKeys: ALL_CTX,
    checks: [],
    findings: [F_INYECTOR, F_BOMBA, F_OTRO],
    defaultBudget: 130_000,
  },
  {
    symptom: 'moto_tpl_llantas',
    label: 'Cambio llantas',
    icon: '🛞',
    contextKeys: ALL_CTX,
    checks: [],
    findings: [F_OTRO],
    defaultBudget: 90_000,
  },
  {
    symptom: 'moto_tpl_preventivo',
    label: 'Mantenimiento preventivo',
    icon: '🧰',
    contextKeys: ALL_CTX,
    checks: [],
    findings: [F_OTRO],
    defaultBudget: 150_000,
  },
];

const DIAG_SYMPTOMS: DiagnosticTemplate[] = [
  {
    symptom: 'moto_no_arranca',
    label: 'No arranca',
    icon: '🔑',
    contextKeys: ALL_CTX,
    checks: MOTO_DIAG_CHECKS,
    findings: FINDINGS_ARRANQUE,
  },
  {
    symptom: 'moto_apagones',
    label: 'Apagones',
    icon: '💨',
    contextKeys: ALL_CTX,
    checks: MOTO_DIAG_CHECKS,
    findings: [F_BOMBA, F_INYECTOR, F_CDI, F_BUJIA, F_OTRO],
  },
  {
    symptom: 'moto_perdida_potencia',
    label: 'Pérdida potencia',
    icon: '📉',
    contextKeys: ALL_CTX,
    checks: MOTO_DIAG_CHECKS,
    findings: FINDINGS_MOTOR,
  },
  {
    symptom: 'moto_ruido_motor',
    label: 'Ruido motor',
    icon: '🔊',
    contextKeys: ALL_CTX,
    checks: MOTO_DIAG_CHECKS,
    findings: [F_KIT, F_BUJIA, F_INYECTOR, F_OTRO],
  },
  {
    symptom: 'moto_problema_electrico',
    label: 'Problema eléctrico',
    icon: '⚡',
    contextKeys: ALL_CTX,
    checks: MOTO_DIAG_CHECKS,
    findings: FINDINGS_ELECTRICO,
  },
  {
    symptom: 'moto_vibracion',
    label: 'Vibración',
    icon: '〰️',
    contextKeys: ALL_CTX,
    checks: MOTO_DIAG_CHECKS,
    findings: [F_KIT, F_INYECTOR, F_OTRO],
  },
];

export const MOTO_QUICK_ORDER = QUICK_TEMPLATES.map((t) => t.symptom);
export const MOTO_DIAG_ORDER = DIAG_SYMPTOMS.map((t) => t.symptom);

const ALL_TEMPLATES = [...QUICK_TEMPLATES, ...DIAG_SYMPTOMS];

function resolveMotoContext(_order: Pick<ServiceOrder, 'deviceType' | 'profileData'>): MotoContextKey {
  return 'default';
}

function resolveMotoContextFromOrder(
  _order: Pick<RepairOrder, 'device_type' | 'profile_data'>,
): MotoContextKey {
  return 'default';
}

export const MOTO_DIAGNOSTIC_PACK: DiagnosticTemplatePack = {
  verticalId: 'moto',
  enabled: true,
  uiMode: 'dual',
  eyebrow: 'Taller de motos',
  title: 'Modo rápido o diagnóstico de falla',
  quickSymptomOrder: MOTO_QUICK_ORDER,
  symptomOrder: MOTO_DIAG_ORDER,
  templates: ALL_TEMPLATES,
  resolveContext: resolveMotoContext,
  resolveContextFromOrder: resolveMotoContextFromOrder,
  contextLabel: () => 'Moto',
  findingLabels: buildFindingLabels(ALL_TEMPLATES),
};

const FAULT_QUICK: Record<string, string> = {
  mantenimiento: 'moto_tpl_preventivo',
  aceite: 'moto_tpl_aceite',
  cadena: 'moto_tpl_kit_arrastre',
  frenos: 'moto_tpl_frenos',
  bateria: 'moto_tpl_bateria',
  carburador: 'moto_tpl_carburador',
  llanta: 'moto_tpl_llantas',
  general: 'moto_tpl_preventivo',
};

const FAULT_DIAG: Record<string, string> = {
  'no-arranca': 'moto_no_arranca',
  electrico: 'moto_problema_electrico',
  potencia: 'moto_perdida_potencia',
  'ruido-motor': 'moto_ruido_motor',
  suspension: 'moto_vibracion',
  escape: 'moto_ruido_motor',
  embrague: 'moto_vibracion',
};

export function normalizeMotoSymptomId(id: string | null | undefined): string | null {
  if (!id) return null;
  if (id.startsWith('moto_tpl_') || id.startsWith('moto_')) return id;
  return FAULT_QUICK[id] ?? FAULT_DIAG[id] ?? id;
}

export function isMotoQuickTemplate(symptomId: string | null | undefined): boolean {
  return Boolean(symptomId?.startsWith('moto_tpl_'));
}

export function suggestMotoMode(
  symptomId: string | null | undefined,
  declaredFault?: string,
): 'rapido' | 'falla' {
  if (symptomId?.startsWith('moto_tpl_')) return 'rapido';
  if (symptomId?.startsWith('moto_')) return 'falla';
  const fault = String(declaredFault ?? '').toLowerCase();
  if (/no arranca|apag|potencia|ruido|eléctric|electrico|vibr|falla/.test(fault)) {
    return 'falla';
  }
  return 'rapido';
}
