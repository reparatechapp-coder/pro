import type { ServiceOrder } from '../../types/order';
import {
  buildFindingLabels,
  type DiagnosticTemplate,
  type DiagnosticTemplatePack,
  type DiagnosticWizardCopy,
  type GuidedFindingOption,
} from './types';

/** Claves de contexto = tipo de equipo (categoría). */
export type ElectroContextKey =
  | 'nevera'
  | 'lavadora'
  | 'aire_ac'
  | 'microondas'
  | 'secadora'
  | 'estufa';

const FINDING_COMPRESOR: GuidedFindingOption = { id: 'elec_compresor', label: 'Compresor' };
const FINDING_TERMOSTATO: GuidedFindingOption = { id: 'elec_termostato', label: 'Termostato' };
const FINDING_RESISTENCIA: GuidedFindingOption = { id: 'elec_resistencia', label: 'Resistencia' };
const FINDING_BOMBA: GuidedFindingOption = { id: 'elec_bomba', label: 'Bomba / drenaje' };
const FINDING_TARJETA: GuidedFindingOption = { id: 'elec_tarjeta', label: 'Tarjeta electrónica' };
const FINDING_SENSOR: GuidedFindingOption = { id: 'elec_sensor', label: 'Sensor' };
const FINDING_VENTILADOR: GuidedFindingOption = { id: 'elec_ventilador', label: 'Ventilador' };
const FINDING_CAPACITOR: GuidedFindingOption = { id: 'elec_capacitor', label: 'Capacitor' };
const FINDING_OTRO: GuidedFindingOption = { id: 'elec_otro', label: 'Otro' };

const FINDINGS_REFRIGERACION: GuidedFindingOption[] = [
  FINDING_COMPRESOR,
  FINDING_TERMOSTATO,
  FINDING_VENTILADOR,
  FINDING_SENSOR,
  FINDING_TARJETA,
  FINDING_CAPACITOR,
  FINDING_OTRO,
];

const FINDINGS_LAVADO: GuidedFindingOption[] = [
  FINDING_BOMBA,
  FINDING_TARJETA,
  FINDING_CAPACITOR,
  FINDING_SENSOR,
  FINDING_RESISTENCIA,
  FINDING_OTRO,
];

const FINDINGS_AC: GuidedFindingOption[] = [
  FINDING_COMPRESOR,
  FINDING_CAPACITOR,
  FINDING_TARJETA,
  FINDING_SENSOR,
  FINDING_VENTILADOR,
  FINDING_OTRO,
];

const FINDINGS_CALOR: GuidedFindingOption[] = [
  FINDING_RESISTENCIA,
  FINDING_TERMOSTATO,
  FINDING_TARJETA,
  FINDING_SENSOR,
  FINDING_CAPACITOR,
  FINDING_OTRO,
];

const CHECKS_ELECTRIC_BASE = [
  'Voltaje en tomacorriente',
  'Continuidad en cable de alimentación',
  'Inspección visual (olor quemado, humedad)',
];

const CHECKS_ON_SITE = [
  'Verificar suministro eléctrico en sitio',
  'Revisar extensión / tomacorriente del cliente',
  'Confirmar acceso y espacio de trabajo',
];

export const ELECTRO_SYMPTOM_ORDER: string[] = [
  'elec_no_enfria',
  'elec_congela_exceso',
  'elec_fuga_agua',
  'elec_ruido_compresor',
  'elec_no_centrifuga',
  'elec_no_desagua',
  'elec_vibracion',
  'elec_fuga',
  'elec_no_enfria_ac',
  'elec_goteo',
  'elec_ruido_ac',
  'elec_error_display',
  'elec_no_calienta_micro',
  'elec_no_gira_plato',
  'elec_no_seca',
  'elec_no_calienta_sec',
  'elec_ruido_tambor',
];

const ELECTRO_TEMPLATES: DiagnosticTemplate[] = [
  {
    symptom: 'elec_no_enfria',
    label: 'No enfría',
    icon: '🧊',
    contextKeys: ['nevera'],
    checks: [
      ...CHECKS_ELECTRIC_BASE,
      '¿Arranca el compresor?',
      'Temperatura en evaporador',
      'Prueba compresor (amperaje arranque)',
      'Revisar ventilador evaporador',
      'Modo diagnóstico (si aplica)',
    ],
    checksOnSite: CHECKS_ON_SITE,
    findings: FINDINGS_REFRIGERACION,
  },
  {
    symptom: 'elec_congela_exceso',
    label: 'Congela en exceso / escarcha',
    icon: '❄️',
    contextKeys: ['nevera'],
    checks: [
      ...CHECKS_ELECTRIC_BASE,
      'Revisar sensor de descongelamiento',
      'Estado del sistema no-frost',
      'Sellos de puerta',
      'Resistencia de deshielo',
    ],
    checksOnSite: CHECKS_ON_SITE,
    findings: [FINDING_SENSOR, FINDING_TERMOSTATO, FINDING_RESISTENCIA, FINDING_TARJETA, FINDING_OTRO],
  },
  {
    symptom: 'elec_fuga_agua',
    label: 'Fuga de agua',
    icon: '💧',
    contextKeys: ['nevera'],
    checks: [
      'Inspeccionar bandeja de desagüe',
      'Manguera de drenaje',
      'Sellos de puerta',
      'Nivel de escarcha / descongelamiento',
    ],
    checksOnSite: [...CHECKS_ON_SITE, 'Ubicación de la fuga en sitio'],
    findings: [FINDING_BOMBA, FINDING_SENSOR, FINDING_OTRO],
  },
  {
    symptom: 'elec_ruido_compresor',
    label: 'Ruido fuerte (compresor/ventilador)',
    icon: '🔊',
    contextKeys: ['nevera'],
    checks: [
      ...CHECKS_ELECTRIC_BASE,
      'Escuchar compresor y ventiladores',
      'Pinza amperimétrica en compresor',
      'Holgura en ventilador',
      'Nivel de vibración',
    ],
    checksOnSite: CHECKS_ON_SITE,
    findings: [FINDING_COMPRESOR, FINDING_VENTILADOR, FINDING_CAPACITOR, FINDING_OTRO],
  },
  {
    symptom: 'elec_no_centrifuga',
    label: 'No centrifuga',
    icon: '🌀',
    contextKeys: ['lavadora'],
    checks: [
      ...CHECKS_ELECTRIC_BASE,
      'Modo diagnóstico / códigos de error',
      'Prueba bomba de drenaje',
      'Continuidad motor / capacitor',
      'Revisar banda y polea',
      'Sensor de tapa / balance',
    ],
    checksOnSite: [...CHECKS_ON_SITE, 'Nivelar equipo en sitio'],
    findings: FINDINGS_LAVADO,
  },
  {
    symptom: 'elec_no_desagua',
    label: 'No desagua',
    icon: '🚿',
    contextKeys: ['lavadora'],
    checks: [
      'Modo diagnóstico',
      'Bomba de drenaje (continuidad / obstrucción)',
      'Manguera y filtro de desagüe',
      'Forzar ciclo de bomba en diagnóstico',
    ],
    checksOnSite: [...CHECKS_ON_SITE, 'Revisar desagüe del cliente'],
    findings: [FINDING_BOMBA, FINDING_TARJETA, FINDING_SENSOR, FINDING_OTRO],
  },
  {
    symptom: 'elec_vibracion',
    label: 'Vibra mucho',
    icon: '📳',
    contextKeys: ['lavadora'],
    checks: [
      'Nivelación del equipo',
      'Amortiguadores / suspensión de tina',
      'Rodamientos de tambor',
      'Contrapeso interno',
    ],
    checksOnSite: [...CHECKS_ON_SITE, 'Superficie de apoyo en sitio'],
    findings: [FINDING_SENSOR, FINDING_TARJETA, FINDING_OTRO],
  },
  {
    symptom: 'elec_fuga',
    label: 'Fuga de agua',
    icon: '💧',
    contextKeys: ['lavadora'],
    checks: [
      'Mangueras de entrada',
      'Empaque de puerta / tapa',
      'Bomba y conexiones',
      'Electroválvulas',
    ],
    checksOnSite: [...CHECKS_ON_SITE, 'Trazar origen de fuga en sitio'],
    findings: [FINDING_BOMBA, FINDING_SENSOR, FINDING_OTRO],
  },
  {
    symptom: 'elec_no_enfria_ac',
    label: 'No enfría',
    icon: '❄️',
    contextKeys: ['aire_ac'],
    checks: [
      ...CHECKS_ELECTRIC_BASE,
      'Presión de gas refrigerante',
      'Prueba compresor (amperaje)',
      'Ventilador unidad condensadora',
      'Filtros y serpentín',
      'Modo diagnóstico / error en display',
    ],
    checksOnSite: [...CHECKS_ON_SITE, 'Acceso a unidad exterior'],
    findings: FINDINGS_AC,
  },
  {
    symptom: 'elec_goteo',
    label: 'Goteo / no drena condensado',
    icon: '💧',
    contextKeys: ['aire_ac'],
    checks: [
      'Línea de drenaje de condensado',
      'Bomba de condensado (split)',
      'Inclinación de unidad evaporadora',
      'Limpieza de bandeja',
    ],
    checksOnSite: CHECKS_ON_SITE,
    findings: [FINDING_BOMBA, FINDING_OTRO],
  },
  {
    symptom: 'elec_ruido_ac',
    label: 'Ruido anormal',
    icon: '🔊',
    contextKeys: ['aire_ac'],
    checks: [
      'Ventilador interior / exterior',
      'Compresor (amperaje y ruido)',
      'Holgura en aspas',
      'Fijación de unidades',
    ],
    checksOnSite: CHECKS_ON_SITE,
    findings: [FINDING_VENTILADOR, FINDING_COMPRESOR, FINDING_CAPACITOR, FINDING_OTRO],
  },
  {
    symptom: 'elec_error_display',
    label: 'Error en display / parpadea',
    icon: '📟',
    contextKeys: ['aire_ac'],
    checks: [
      'Decodificar código de error (manual)',
      'Sensores de temperatura',
      'Comunicación tarjetas indoor/outdoor',
      'Continuidad en sensores',
    ],
    checksOnSite: CHECKS_ON_SITE,
    findings: [FINDING_TARJETA, FINDING_SENSOR, FINDING_CAPACITOR, FINDING_OTRO],
  },
  {
    symptom: 'elec_no_calienta_micro',
    label: 'No calienta',
    icon: '🔥',
    contextKeys: ['microondas'],
    checks: [
      ...CHECKS_ELECTRIC_BASE,
      'Interruptor de puerta',
      'Continuidad magnetrón / fusibles',
      'Transformador de alta',
      'Diagnóstico de tarjeta',
    ],
    findings: [FINDING_RESISTENCIA, FINDING_TARJETA, FINDING_CAPACITOR, FINDING_OTRO],
  },
  {
    symptom: 'elec_no_gira_plato',
    label: 'Plato no gira',
    icon: '🔄',
    contextKeys: ['microondas'],
    checks: [
      'Motor del plato',
      'Acople del plato',
      'Continuidad motor',
    ],
    findings: [FINDING_TARJETA, FINDING_CAPACITOR, FINDING_OTRO],
  },
  {
    symptom: 'elec_no_seca',
    label: 'No seca',
    icon: '👕',
    contextKeys: ['secadora'],
    checks: [
      ...CHECKS_ELECTRIC_BASE,
      'Resistencia de calor',
      'Fusible térmico',
      'Sensor de humedad',
      'Flujo de aire y ducto',
    ],
    checksOnSite: CHECKS_ON_SITE,
    findings: FINDINGS_CALOR,
  },
  {
    symptom: 'elec_no_calienta_sec',
    label: 'No calienta',
    icon: '🔥',
    contextKeys: ['secadora'],
    checks: [
      'Continuidad resistencia',
      'Termostato / bimetálico',
      'Sensor de temperatura',
    ],
    checksOnSite: CHECKS_ON_SITE,
    findings: FINDINGS_CALOR,
  },
  {
    symptom: 'elec_ruido_tambor',
    label: 'Ruido en tambor',
    icon: '🔊',
    contextKeys: ['secadora'],
    checks: [
      'Rodamientos de tambor',
      'Correa / polea',
      'Objetos atrapados',
    ],
    checksOnSite: CHECKS_ON_SITE,
    findings: [FINDING_SENSOR, FINDING_TARJETA, FINDING_OTRO],
  },
];

export const ELECTRO_WIZARD_COPY: DiagnosticWizardCopy = {
  steps: [
    { id: 1, label: 'Síntoma principal' },
    { id: 2, label: 'Pruebas realizadas' },
    { id: 3, label: 'Hallazgo' },
    { id: 4, label: 'Casos similares' },
  ],
  symptomTitle: 'Síntoma principal',
  symptomHint: 'Elige el síntoma que reportó el cliente. Puedes cambiarlo antes de enviar el presupuesto.',
  checksTitlePrefix: 'Pruebas realizadas',
  checksHint: 'Marca las pruebas que ya hiciste en taller o en la visita.',
  findingTitle: 'Hallazgo',
  findingHint: 'Componente o causa principal confirmada tras las pruebas.',
  confidenceTitle: 'Nivel de confianza',
  similarTitle: 'Casos similares en tu taller',
  similarHint: 'Historial del taller con el mismo síntoma — no IA generativa.',
  onSiteBadge: 'Visita a domicilio',
  inShopBadge: 'Diagnóstico en taller',
};

function resolveElectroContext(
  order: Pick<ServiceOrder, 'deviceType' | 'profileData'>,
): ElectroContextKey {
  const raw = String(order.profileData?.category ?? order.deviceType ?? '').toLowerCase();
  if (/nevera|refriger|congel/.test(raw)) return 'nevera';
  if (/lavadora/.test(raw)) return 'lavadora';
  if (/aire|ac split|climat|split/.test(raw)) return 'aire_ac';
  if (/micro/.test(raw)) return 'microondas';
  if (/secadora/.test(raw)) return 'secadora';
  if (/estufa|horno|cocina/.test(raw)) return 'estufa';
  return 'nevera';
}

function contextLabel(key: string): string {
  const map: Record<string, string> = {
    nevera: 'Nevera',
    lavadora: 'Lavadora',
    aire_ac: 'Aire acondicionado',
    microondas: 'Microondas',
    secadora: 'Secadora',
    estufa: 'Estufa',
  };
  return map[key] ?? key;
}

/** Domicilio si `attentionMode` o legacy `onSite`. */
export function resolveElectroOnSite(order: Pick<ServiceOrder, 'profileData'>): boolean {
  const pd = order.profileData ?? {};
  const mode = String(pd.attentionMode ?? '').toLowerCase();
  if (mode === 'domicilio') return true;
  if (mode === 'taller') return false;
  return pd.onSite === 'true';
}

export const ELECTRO_DIAGNOSTIC_PACK: DiagnosticTemplatePack = {
  verticalId: 'electrodomesticos',
  enabled: true,
  eyebrow: 'Diagnóstico técnico · Línea blanca',
  title: 'Revisión guiada',
  symptomOrder: ELECTRO_SYMPTOM_ORDER,
  templates: ELECTRO_TEMPLATES,
  resolveContext: resolveElectroContext,
  resolveContextFromOrder: (ro) =>
    resolveElectroContext({
      deviceType: ro.device_type ?? '',
      profileData: (ro.profile_data as Record<string, string>) ?? {},
    }),
  contextLabel,
  findingLabels: buildFindingLabels(ELECTRO_TEMPLATES),
  wizardCopy: ELECTRO_WIZARD_COPY,
  supportsOnSite: true,
  resolveOnSite: resolveElectroOnSite,
};

/** Migra fallas legacy del perfil a IDs del pack. */
export function normalizeElectroSymptomId(id: string | null | undefined): string | null {
  if (!id) return null;
  const legacy: Record<string, string> = {
    'no-enfria': 'elec_no_enfria',
    'no-enciende': 'elec_no_enfria',
    'no-lava': 'elec_no_centrifuga',
    'fuga-agua': 'elec_fuga',
    'no-calienta': 'elec_no_calienta_sec',
    ruido: 'elec_ruido_compresor',
    'no-drena': 'elec_no_desagua',
    'no-gira': 'elec_no_gira_plato',
    'no-seca': 'elec_no_seca',
    escarcha: 'elec_congela_exceso',
    tarjeta: 'elec_error_display',
  };
  return legacy[id] ?? id;
}
