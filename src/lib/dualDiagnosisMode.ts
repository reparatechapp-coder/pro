import { suggestCarMode } from '../data/diagnosticTemplates/carro';
import { suggestMotoMode } from '../data/diagnosticTemplates/moto';
import type { DiagnosticTemplatePack } from '../data/diagnosticTemplates/types';

export function suggestDualMode(
  pack: DiagnosticTemplatePack,
  symptomId: string | null | undefined,
  declaredFault?: string,
): 'rapido' | 'falla' {
  if (pack.verticalId === 'moto') return suggestMotoMode(symptomId, declaredFault);
  return suggestCarMode(symptomId, declaredFault);
}

export function isDualQuickTemplate(symptomId: string | null | undefined): boolean {
  return Boolean(symptomId?.includes('_tpl_'));
}
