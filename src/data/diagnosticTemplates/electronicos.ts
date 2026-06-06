import type { ServiceOrder } from '../../types/order';
import {
  buildFindingLabels,
  type DiagnosisConfidence,
  type DiagnosticTemplate,
  type DiagnosticTemplatePack,
  type GuidedFindingOption,
} from './types';

export type { DiagnosisConfidence, GuidedFindingOption, DiagnosticTemplate };

/** @deprecated Use string symptom ids from pack; kept for compat exports. */
export type GuidedDeviceType = 'celular' | 'computador' | 'consola';

/** @deprecated Prefer string symptom ids (ele_no_carga, …). */
export type GuidedSymptomId = 'no_carga' | 'no_enciende' | 'sin_imagen' | 'sobrecalentamiento';

export const GUIDED_SYMPTOM_ORDER: string[] = [
  'ele_no_carga',
  'ele_no_enciende',
  'ele_sin_imagen',
  'ele_sobrecalienta',
];

const BASE_FINDINGS_CHARGE: GuidedFindingOption[] = [
  { id: 'puerto_carga', label: 'Puerto de carga' },
  { id: 'flex_carga', label: 'Flex de carga' },
  { id: 'bateria', label: 'Batería' },
  { id: 'ic_carga', label: 'IC de carga' },
  { id: 'otro', label: 'Otro' },
];

const BASE_FINDINGS_POWER: GuidedFindingOption[] = [
  { id: 'bateria', label: 'Batería' },
  { id: 'flex_bateria', label: 'Flex batería' },
  { id: 'ic_carga', label: 'IC Tristar / PMIC' },
  { id: 'corto_principal', label: 'Corto principal' },
  { id: 'placa', label: 'Placa / lógica' },
  { id: 'otro', label: 'Otro' },
];

const BASE_FINDINGS_DISPLAY: GuidedFindingOption[] = [
  { id: 'pantalla', label: 'Pantalla / display' },
  { id: 'tactil', label: 'Táctil / digitalizador' },
  { id: 'flex_pantalla', label: 'Flex de pantalla' },
  { id: 'placa', label: 'Placa / GPU' },
  { id: 'software', label: 'Software / firmware' },
  { id: 'otro', label: 'Otro' },
];

const BASE_FINDINGS_HEAT: GuidedFindingOption[] = [
  { id: 'ventilador', label: 'Ventilador / disipador' },
  { id: 'pasta_termica', label: 'Pasta térmica / disipación' },
  { id: 'bateria', label: 'Batería hinchada' },
  { id: 'corto_principal', label: 'Corto / consumo anormal' },
  { id: 'software', label: 'Proceso / software' },
  { id: 'otro', label: 'Otro' },
];

const ELECTRONICS_TEMPLATES: DiagnosticTemplate[] = [
  {
    symptom: 'ele_no_carga',
    label: 'No carga',
    icon: '🔌',
    contextKeys: ['celular', 'computador', 'consola'],
    checks: [
      'Inspección visual',
      'Revisar puerto de carga',
      'Medir consumo en fuente',
      'Probar otro cable / cargador',
      'Probar otro flex de carga',
      'Medición de línea VBUS',
      'Cámara térmica',
    ],
    findings: BASE_FINDINGS_CHARGE,
  },
  {
    symptom: 'ele_no_enciende',
    label: 'No enciende',
    icon: '⚫',
    contextKeys: ['celular', 'computador', 'consola'],
    checks: [
      'Inspección visual',
      'Medir consumo en fuente',
      'Probar batería externa / eliminador',
      'Revisar flex de batería',
      'Detectar corto en línea principal',
      'Revisar botón power',
      'Cámara térmica',
    ],
    findings: BASE_FINDINGS_POWER,
  },
  {
    symptom: 'ele_sin_imagen',
    label: 'Sin imagen',
    icon: '📺',
    contextKeys: ['celular', 'computador', 'consola'],
    checks: [
      'Inspección visual de pantalla',
      'Probar imagen con linterna / retroiluminado',
      'Revisar flex de pantalla',
      'Probar display externo (PC/consola)',
      'Medir consumo',
      'Revisar conector interno',
    ],
    findings: BASE_FINDINGS_DISPLAY,
  },
  {
    symptom: 'ele_sobrecalienta',
    label: 'Sobrecalentamiento',
    icon: '🌡️',
    contextKeys: ['celular', 'computador', 'consola'],
    checks: [
      'Inspección visual',
      'Medir consumo en reposo',
      'Medir consumo bajo carga',
      'Cámara térmica',
      'Revisar ventilación / rejillas',
      'Revisar estado de batería',
      'Monitorear procesos (PC)',
    ],
    findings: BASE_FINDINGS_HEAT,
  },
];

function resolveElectronicsContext(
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

function contextLabel(key: string): string {
  const map: Record<string, string> = {
    celular: 'Celular / tablet',
    computador: 'Computador',
    consola: 'Consola',
  };
  return map[key] ?? key;
}

export const ELECTRONICS_DIAGNOSTIC_PACK: DiagnosticTemplatePack = {
  verticalId: 'electronicos',
  enabled: true,
  eyebrow: 'Centro de diagnóstico',
  title: 'Flujo guiado',
  symptomOrder: GUIDED_SYMPTOM_ORDER,
  templates: ELECTRONICS_TEMPLATES,
  resolveContext: resolveElectronicsContext,
  resolveContextFromOrder: (ro) =>
    resolveElectronicsContext({
      deviceType: (ro.device_type as ServiceOrder['deviceType']) || 'celular',
      profileData: ro.profile_data ?? {},
    }),
  contextLabel,
  findingLabels: buildFindingLabels(ELECTRONICS_TEMPLATES),
};

/** @deprecated Use ELECTRONICS_DIAGNOSTIC_PACK.templates */
export const ELECTRONICS_DIAGNOSTIC_TEMPLATES = ELECTRONICS_TEMPLATES;

export function templateForSymptom(
  symptom: string,
  deviceType: GuidedDeviceType,
): DiagnosticTemplate | undefined {
  return ELECTRONICS_TEMPLATES.find(
    (t) => t.symptom === symptom && t.contextKeys.includes(deviceType),
  );
}

export function findingLabel(template: DiagnosticTemplate | undefined, findingId: string): string {
  if (!template) return findingId;
  return template.findings.find((f) => f.id === findingId)?.label ?? findingId;
}

export function allFindingLabels(): Record<string, string> {
  return ELECTRONICS_DIAGNOSTIC_PACK.findingLabels;
}

/** Migra síntomas legacy guardados en órdenes antiguas. */
export function normalizeSymptomId(id: string | null | undefined): string | null {
  if (!id) return null;
  const legacy: Record<string, string> = {
    no_carga: 'ele_no_carga',
    no_enciende: 'ele_no_enciende',
    sin_imagen: 'ele_sin_imagen',
    sobrecalentamiento: 'ele_sobrecalienta',
  };
  return legacy[id] ?? id;
}
