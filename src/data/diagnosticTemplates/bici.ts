import type { ServiceOrder } from '../../types/order';
import type { RepairOrder } from '../../types/database';
import {
  buildFindingLabels,
  type DiagnosticTemplate,
  type DiagnosticTemplatePack,
  type GuidedFindingOption,
} from './types';

export type BiciContextKey = 'mtb' | 'ruta' | 'urbana' | 'electrica' | 'default';

export const BICI_SAFETY_CHECKLIST = [
  { id: 'bici_safe_freno_del', label: 'Freno delantero' },
  { id: 'bici_safe_freno_tra', label: 'Freno trasero' },
  { id: 'bici_safe_direccion', label: 'Dirección' },
  { id: 'bici_safe_rueda_del', label: 'Rueda delantera' },
  { id: 'bici_safe_rueda_tra', label: 'Rueda trasera' },
  { id: 'bici_safe_ejes', label: 'Ajuste ejes' },
  { id: 'bici_safe_presion', label: 'Presión neumáticos' },
] as const;

const F_CADENA: GuidedFindingOption = { id: 'bici_cadena_estirada', label: 'Cadena estirada / desgastada' };
const F_CASSETTE: GuidedFindingOption = { id: 'bici_cassette_desgastado', label: 'Cassette / piñones desgastados' };
const F_PASTILLAS: GuidedFindingOption = { id: 'bici_pastillas_gastadas', label: 'Pastillas de freno gastadas' };
const F_DISCO: GuidedFindingOption = { id: 'bici_disco_doblado', label: 'Disco de freno doblado' };
const F_RADIO: GuidedFindingOption = { id: 'bici_radio_roto', label: 'Radio roto / rueda descentrada' };
const F_RODAMIENTO: GuidedFindingOption = { id: 'bici_rodamiento_danado', label: 'Rodamiento dañado' };
const F_MOTOR: GuidedFindingOption = { id: 'bici_motor_asistencia', label: 'Falla motor de asistencia' };
const F_BATERIA: GuidedFindingOption = { id: 'bici_bateria_ebike', label: 'Batería e-bike degradada' };
const F_CABLEADO: GuidedFindingOption = { id: 'bici_cableado_desgastado', label: 'Cableado / fundas desgastadas' };
const F_OTRO: GuidedFindingOption = { id: 'bici_otro', label: 'Otro hallazgo' };

const FINDINGS_GENERAL: GuidedFindingOption[] = [
  F_CADENA,
  F_CASSETTE,
  F_PASTILLAS,
  F_DISCO,
  F_RADIO,
  F_RODAMIENTO,
  F_CABLEADO,
  F_OTRO,
];

const FINDINGS_EBIKE: GuidedFindingOption[] = [
  F_MOTOR,
  F_BATERIA,
  F_CADENA,
  F_PASTILLAS,
  F_RODAMIENTO,
  F_OTRO,
];

const ALL_CONTEXTS: BiciContextKey[] = ['mtb', 'ruta', 'urbana', 'electrica', 'default'];

const BICI_TEMPLATES: DiagnosticTemplate[] = [
  {
    symptom: 'bici_tpl_tuneup_basico',
    label: 'Tune-Up básico',
    icon: '🔧',
    contextKeys: ALL_CONTEXTS,
    checks: [],
    findings: FINDINGS_GENERAL,
    defaultBudget: 60_000,
  },
  {
    symptom: 'bici_tpl_tuneup_completo',
    label: 'Tune-Up completo',
    icon: '🧰',
    contextKeys: ALL_CONTEXTS,
    checks: [],
    findings: FINDINGS_GENERAL,
    defaultBudget: 95_000,
  },
  {
    symptom: 'bici_tpl_cambio_cadena',
    label: 'Cambio cadena',
    icon: '⛓️',
    contextKeys: ALL_CONTEXTS,
    checks: [],
    findings: [F_CADENA, F_CASSETTE, F_RODAMIENTO, F_OTRO],
    defaultBudget: 120_000,
  },
  {
    symptom: 'bici_tpl_ajuste_cambios',
    label: 'Ajuste cambios',
    icon: '⚙️',
    contextKeys: ALL_CONTEXTS,
    checks: [],
    findings: [F_CADENA, F_CASSETTE, F_CABLEADO, F_OTRO],
    defaultBudget: 45_000,
  },
  {
    symptom: 'bici_tpl_purga_frenos',
    label: 'Purga frenos',
    icon: '🛑',
    contextKeys: ALL_CONTEXTS,
    checks: [],
    findings: [F_PASTILLAS, F_DISCO, F_RODAMIENTO, F_OTRO],
    defaultBudget: 55_000,
  },
  {
    symptom: 'bici_tpl_centrado_rueda',
    label: 'Centrado rueda',
    icon: '🎯',
    contextKeys: ALL_CONTEXTS,
    checks: [],
    findings: [F_RADIO, F_RODAMIENTO, F_OTRO],
    defaultBudget: 40_000,
  },
  {
    symptom: 'bici_tpl_suspension',
    label: 'Servicio suspensión',
    icon: '🔩',
    contextKeys: ['mtb', 'electrica', 'default'],
    checks: [],
    findings: [F_RODAMIENTO, F_OTRO],
    defaultBudget: 90_000,
  },
  {
    symptom: 'bici_tpl_ebike',
    label: 'Diagnóstico e-bike',
    icon: '⚡',
    contextKeys: ['electrica', 'default'],
    checks: [],
    findings: FINDINGS_EBIKE,
    defaultBudget: 80_000,
  },
];

export const BICI_SYMPTOM_ORDER = BICI_TEMPLATES.map((t) => t.symptom);

function normalizeBikeType(raw: string | undefined): BiciContextKey {
  const s = String(raw ?? '').toLowerCase();
  if (s.includes('eléct') || s.includes('elect') || s.includes('e-bike')) return 'electrica';
  if (s.includes('mtb') || s.includes('montaña')) return 'mtb';
  if (s.includes('ruta')) return 'ruta';
  if (s.includes('urbana') || s.includes('infantil')) return 'urbana';
  return 'default';
}

function resolveBiciContext(order: Pick<ServiceOrder, 'deviceType' | 'profileData'>): BiciContextKey {
  const pd = order.profileData ?? {};
  if (pd.bikeType) return normalizeBikeType(pd.bikeType);
  return normalizeBikeType(order.deviceType);
}

function resolveBiciContextFromOrder(
  order: Pick<RepairOrder, 'device_type' | 'profile_data'>,
): BiciContextKey {
  const pd = order.profile_data ?? {};
  if (pd.bikeType) return normalizeBikeType(pd.bikeType);
  return normalizeBikeType(order.device_type ?? undefined);
}

const BICI_CONTEXT_LABELS: Record<BiciContextKey, string> = {
  mtb: 'MTB',
  ruta: 'Ruta',
  urbana: 'Urbana',
  electrica: 'Eléctrica',
  default: 'Bicicleta',
};

export const BICI_DIAGNOSTIC_PACK: DiagnosticTemplatePack = {
  verticalId: 'bici',
  enabled: true,
  uiMode: 'workshop',
  eyebrow: 'Taller de bicicletas',
  title: 'Diagnóstico orientado a taller',
  symptomOrder: BICI_SYMPTOM_ORDER,
  templates: BICI_TEMPLATES,
  safetyChecklist: BICI_SAFETY_CHECKLIST,
  resolveContext: resolveBiciContext,
  resolveContextFromOrder: resolveBiciContextFromOrder,
  contextLabel: (key) => BICI_CONTEXT_LABELS[key as BiciContextKey] ?? key,
  findingLabels: buildFindingLabels(BICI_TEMPLATES),
};

const FAULT_TO_TEMPLATE: Record<string, string> = {
  frenos: 'bici_tpl_purga_frenos',
  cambios: 'bici_tpl_ajuste_cambios',
  pinchazo: 'bici_tpl_centrado_rueda',
  cadena: 'bici_tpl_cambio_cadena',
  ruedas: 'bici_tpl_centrado_rueda',
  suspension: 'bici_tpl_suspension',
  electrico: 'bici_tpl_ebike',
  general: 'bici_tpl_tuneup_basico',
};

export function normalizeBiciSymptomId(id: string | null | undefined): string | null {
  if (!id) return null;
  if (id.startsWith('bici_tpl_') || id.startsWith('bici_')) return id;
  return FAULT_TO_TEMPLATE[id] ?? id;
}

export function biciSafetyComplete(done: string[]): boolean {
  return BICI_SAFETY_CHECKLIST.every((item) => done.includes(item.id));
}

export function biciSafetyPending(done: string[]): string[] {
  return BICI_SAFETY_CHECKLIST.filter((item) => !done.includes(item.id)).map((item) => item.label);
}
