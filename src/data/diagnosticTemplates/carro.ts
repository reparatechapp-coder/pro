import type { ServiceOrder } from '../../types/order';
import type { RepairOrder } from '../../types/database';
import {
  buildFindingLabels,
  type DiagnosticTemplate,
  type DiagnosticTemplatePack,
  type GuidedFindingOption,
} from './types';

export type CarroContextKey = 'default';

const CAR_DIAG_CHECKS = [
  'Lectura OBD / códigos DTC',
  'Voltaje batería (reposo y arranque)',
  'Prueba alternador / carga',
  'Presión de combustible',
  'Compresión cilindros (referencia)',
  'Inspección visual de frenos',
  'Prueba en ruta (referencia)',
];

const F_BATERIA: GuidedFindingOption = { id: 'car_bateria', label: 'Batería descargada / dañada' };
const F_ALTERNADOR: GuidedFindingOption = { id: 'car_alternador', label: 'Alternador sin carga' };
const F_ARRANQUE: GuidedFindingOption = { id: 'car_motor_arranque', label: 'Motor de arranque' };
const F_SENSOR: GuidedFindingOption = { id: 'car_sensor_ckp', label: 'Sensor CKP / posición cigüeñal' };
const F_BOMBA: GuidedFindingOption = { id: 'car_bomba_combustible', label: 'Bomba de combustible' };
const F_PASTILLAS: GuidedFindingOption = { id: 'car_pastillas', label: 'Pastillas de freno gastadas' };
const F_DISCO: GuidedFindingOption = { id: 'car_disco', label: 'Disco de freno dañado' };
const F_AC: GuidedFindingOption = { id: 'car_compresor_ac', label: 'Compresor A/C' };
const F_TERMOSTATO: GuidedFindingOption = { id: 'car_termostato', label: 'Termostato / refrigeración' };
const F_OTRO: GuidedFindingOption = { id: 'car_otro', label: 'Otro hallazgo' };

const FINDINGS_ARRANQUE: GuidedFindingOption[] = [
  F_BATERIA,
  F_ALTERNADOR,
  F_ARRANQUE,
  F_SENSOR,
  F_BOMBA,
  F_TERMOSTATO,
  F_OTRO,
];

const FINDINGS_FRENOS: GuidedFindingOption[] = [F_PASTILLAS, F_DISCO, F_OTRO];

const FINDINGS_GENERAL: GuidedFindingOption[] = [
  F_BATERIA,
  F_ALTERNADOR,
  F_PASTILLAS,
  F_DISCO,
  F_BOMBA,
  F_AC,
  F_OTRO,
];

const ALL_CTX: CarroContextKey[] = ['default'];

const QUICK_TEMPLATES: DiagnosticTemplate[] = [
  {
    symptom: 'car_tpl_aceite',
    label: 'Servicio aceite',
    icon: '🛢️',
    contextKeys: ALL_CTX,
    checks: [],
    findings: [F_OTRO],
    defaultBudget: 180_000,
  },
  {
    symptom: 'car_tpl_frenos',
    label: 'Servicio frenos',
    icon: '🛑',
    contextKeys: ALL_CTX,
    checks: [],
    findings: FINDINGS_FRENOS,
    defaultBudget: 220_000,
  },
  {
    symptom: 'car_tpl_bateria',
    label: 'Cambio batería',
    icon: '🔋',
    contextKeys: ALL_CTX,
    checks: [],
    findings: [F_BATERIA, F_ALTERNADOR, F_OTRO],
    defaultBudget: 280_000,
  },
  {
    symptom: 'car_tpl_alineacion',
    label: 'Alineación',
    icon: '🎯',
    contextKeys: ALL_CTX,
    checks: [],
    findings: [F_OTRO],
    defaultBudget: 90_000,
  },
  {
    symptom: 'car_tpl_balanceo',
    label: 'Balanceo',
    icon: '⚖️',
    contextKeys: ALL_CTX,
    checks: [],
    findings: [F_OTRO],
    defaultBudget: 60_000,
  },
  {
    symptom: 'car_tpl_ac',
    label: 'Servicio A/C',
    icon: '❄️',
    contextKeys: ALL_CTX,
    checks: [],
    findings: [F_AC, F_OTRO],
    defaultBudget: 150_000,
  },
  {
    symptom: 'car_tpl_obd',
    label: 'Escaneo OBD',
    icon: '🖥️',
    contextKeys: ALL_CTX,
    checks: [],
    findings: FINDINGS_GENERAL,
    defaultBudget: 80_000,
  },
  {
    symptom: 'car_tpl_preventivo',
    label: 'Mantenimiento preventivo',
    icon: '🧰',
    contextKeys: ALL_CTX,
    checks: [],
    findings: [F_OTRO],
    defaultBudget: 200_000,
  },
];

const DIAG_SYMPTOMS: DiagnosticTemplate[] = [
  {
    symptom: 'car_sym_no_arranca',
    label: 'No arranca',
    icon: '🔑',
    contextKeys: ALL_CTX,
    checks: CAR_DIAG_CHECKS,
    findings: FINDINGS_ARRANQUE,
  },
  {
    symptom: 'car_sym_sobrecalienta',
    label: 'Sobrecalienta',
    icon: '🌡️',
    contextKeys: ALL_CTX,
    checks: CAR_DIAG_CHECKS,
    findings: [F_TERMOSTATO, F_BOMBA, F_OTRO],
  },
  {
    symptom: 'car_sym_check_engine',
    label: 'Check Engine',
    icon: '⚠️',
    contextKeys: ALL_CTX,
    checks: CAR_DIAG_CHECKS,
    findings: [F_SENSOR, F_BOMBA, F_BATERIA, F_OTRO],
  },
  {
    symptom: 'car_sym_vibracion',
    label: 'Vibración',
    icon: '〰️',
    contextKeys: ALL_CTX,
    checks: CAR_DIAG_CHECKS,
    findings: [F_DISCO, F_PASTILLAS, F_OTRO],
  },
  {
    symptom: 'car_sym_potencia',
    label: 'Pérdida potencia',
    icon: '📉',
    contextKeys: ALL_CTX,
    checks: CAR_DIAG_CHECKS,
    findings: [F_BOMBA, F_SENSOR, F_BATERIA, F_OTRO],
  },
  {
    symptom: 'car_sym_electrico',
    label: 'Problema eléctrico',
    icon: '⚡',
    contextKeys: ALL_CTX,
    checks: CAR_DIAG_CHECKS,
    findings: [F_BATERIA, F_ALTERNADOR, F_SENSOR, F_OTRO],
  },
];

export const CAR_QUICK_ORDER = QUICK_TEMPLATES.map((t) => t.symptom);
export const CAR_DIAG_ORDER = DIAG_SYMPTOMS.map((t) => t.symptom);

const ALL_TEMPLATES = [...QUICK_TEMPLATES, ...DIAG_SYMPTOMS];

function resolveCarContext(_order: Pick<ServiceOrder, 'deviceType' | 'profileData'>): CarroContextKey {
  return 'default';
}

function resolveCarContextFromOrder(
  _order: Pick<RepairOrder, 'device_type' | 'profile_data'>,
): CarroContextKey {
  return 'default';
}

export const CARRO_DIAGNOSTIC_PACK: DiagnosticTemplatePack = {
  verticalId: 'carro',
  enabled: true,
  uiMode: 'dual',
  eyebrow: 'Taller automotriz',
  title: 'Modo rápido o diagnóstico de falla',
  quickSymptomOrder: CAR_QUICK_ORDER,
  symptomOrder: CAR_DIAG_ORDER,
  templates: ALL_TEMPLATES,
  resolveContext: resolveCarContext,
  resolveContextFromOrder: resolveCarContextFromOrder,
  contextLabel: () => 'Vehículo',
  findingLabels: buildFindingLabels(ALL_TEMPLATES),
};

const FAULT_QUICK: Record<string, string> = {
  aceite: 'car_tpl_aceite',
  frenos: 'car_tpl_frenos',
  ac: 'car_tpl_ac',
  alineacion: 'car_tpl_alineacion',
};

const FAULT_DIAG: Record<string, string> = {
  'no-arranca': 'car_sym_no_arranca',
  sobrecalienta: 'car_sym_sobrecalienta',
  electrico: 'car_sym_electrico',
  potencia: 'car_sym_potencia',
  'ruido-motor': 'car_sym_vibracion',
  direccion: 'car_sym_vibracion',
};

export function normalizeCarSymptomId(id: string | null | undefined): string | null {
  if (!id) return null;
  if (id.startsWith('car_tpl_') || id.startsWith('car_sym_')) return id;
  return FAULT_QUICK[id] ?? FAULT_DIAG[id] ?? id;
}

export function isCarQuickTemplate(symptomId: string | null | undefined): boolean {
  return Boolean(symptomId?.startsWith('car_tpl_'));
}

export function suggestCarMode(
  symptomId: string | null | undefined,
  declaredFault?: string,
): 'rapido' | 'falla' {
  if (symptomId?.startsWith('car_sym_')) return 'falla';
  if (symptomId?.startsWith('car_tpl_')) return 'rapido';
  const fault = String(declaredFault ?? '').toLowerCase();
  if (/no arranca|check engine|sobrecalient|vibr|potencia|eléctric|electrico|testigo/.test(fault)) {
    return 'falla';
  }
  return 'rapido';
}
