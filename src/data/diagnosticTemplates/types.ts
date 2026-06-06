import type { ServiceOrder } from '../../types/order';
import type { RepairOrder } from '../../types/database';

export type DiagnosisConfidence = 25 | 50 | 75 | 100;

export interface GuidedFindingOption {
  id: string;
  label: string;
}

export interface DiagnosticTemplate {
  /** ID estable del síntoma (prefijo por vertical: ele_, car_, …). */
  symptom: string;
  label: string;
  icon: string;
  /** Claves de contexto (tipo equipo, variante, categoría…). */
  contextKeys: string[];
  checks: string[];
  /** Pruebas adicionales cuando el servicio es a domicilio (`supportsOnSite`). */
  checksOnSite?: string[];
  findings: GuidedFindingOption[];
  /** Presupuesto sugerido al elegir plantilla rápida (mano de obra). */
  defaultBudget?: number;
}

/** Textos del wizard — cada vertical define los suyos (no copiar electrónicos). */
export interface DiagnosticWizardCopy {
  steps: ReadonlyArray<{ id: number; label: string }>;
  symptomTitle: string;
  symptomHint: string;
  checksTitlePrefix: string;
  checksHint: string;
  findingTitle: string;
  findingHint: string;
  confidenceTitle: string;
  similarTitle: string;
  similarHint: string;
  onSiteBadge: string;
  inShopBadge: string;
}

/** Pack de plantillas para el wizard guiado multivertical. */
export interface DiagnosticTemplatePack {
  verticalId: string;
  enabled: boolean;
  eyebrow: string;
  title: string;
  symptomOrder: string[];
  templates: DiagnosticTemplate[];
  resolveContext: (order: Pick<ServiceOrder, 'deviceType' | 'profileData'>) => string;
  resolveContextFromOrder: (order: Pick<RepairOrder, 'device_type' | 'profile_data'>) => string;
  contextLabel: (contextKey: string) => string;
  findingLabels: Record<string, string>;
  /** Copy del wizard (pasos, títulos). */
  wizardCopy?: DiagnosticWizardCopy;
  /** `workshop` = checklist + plantillas (bici); `wizard` = flujo guiado completo; `dual` = rápido + falla (carros). */
  uiMode?: 'wizard' | 'workshop' | 'dual';
  /** Orden de plantillas rápidas (`dual` / prefijo `*_tpl_*`). */
  quickSymptomOrder?: string[];
  /** Items del checklist de seguridad (ids estables). */
  safetyChecklist?: ReadonlyArray<{ id: string; label: string }>;
  /** Vertical con diagnóstico en taller vs domicilio. */
  supportsOnSite?: boolean;
  resolveOnSite?: (order: Pick<ServiceOrder, 'profileData'>) => boolean;
}

export function templateForSymptom(
  pack: DiagnosticTemplatePack,
  symptom: string,
  contextKey: string,
): DiagnosticTemplate | undefined {
  return pack.templates.find(
    (t) => t.symptom === symptom && t.contextKeys.includes(contextKey),
  );
}

export function buildFindingLabels(templates: DiagnosticTemplate[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const t of templates) {
    for (const f of t.findings) map[f.id] = f.label;
  }
  return map;
}

export const DISABLED_DIAGNOSTIC_PACK: DiagnosticTemplatePack = {
  verticalId: 'none',
  enabled: false,
  eyebrow: 'Centro de diagnóstico',
  title: 'Flujo guiado',
  symptomOrder: [],
  templates: [],
  resolveContext: () => 'default',
  resolveContextFromOrder: () => 'default',
  contextLabel: () => 'Equipo',
  findingLabels: {},
};
