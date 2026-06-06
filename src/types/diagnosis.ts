export type ApprovalStatus = 'borrador' | 'enviado' | 'aprobado' | 'rechazado';

import type { DiagnosisConfidence } from '../data/diagnosticTemplates/types';

export interface BudgetItem {
  id: string;
  kind: 'repuesto' | 'mano_obra';
  label: string;
  /** Precio de venta al cliente */
  amount: number;
  /** Costo del repuesto (solo aplica a kind repuesto; para margen en vivo). */
  unitCost?: number;
}

export interface DiagnosisDraft {
  technician: string;
  components: string[];
  observations: string;
  photos: string[];
  /** Evidencia DVI que el cliente ve en el portal (fotos comprimidas). */
  media: string[];
  /** Enlace opcional a un video (Drive, YouTube, WhatsApp…). */
  videoUrl: string | null;
  budgetItems: BudgetItem[];
  shareToken: string | null;
  approvalStatus: ApprovalStatus;
  sentAt: string | null;
  decidedAt: string | null;
  rejectionReason: string | null;
  /** Diagnóstico guiado — síntoma estructurado (id por vertical). */
  symptomId: string | null;
  checksDone: string[];
  findingId: string | null;
  confidence: DiagnosisConfidence | null;
  /** Electro — reparar vs reemplazar equipo. */
  serviceRecommendation: 'reparar' | 'reemplazar' | null;
  /** Bici — checklist de seguridad (ids bici_safe_*). */
  safetyChecksDone: string[];
  /** Carros — modo rápido vs diagnóstico de falla. */
  carMode: 'rapido' | 'falla' | null;
}

export const DIAGNOSIS_COMPONENTS: { id: string; label: string }[] = [
  { id: 'puerto_carga', label: 'Puerto de carga' },
  { id: 'flex_carga', label: 'Flex de carga' },
  { id: 'bateria', label: 'Batería' },
  { id: 'pantalla', label: 'Pantalla / display' },
  { id: 'tactil', label: 'Táctil' },
  { id: 'camara', label: 'Cámara' },
  { id: 'microfono', label: 'Micrófono' },
  { id: 'altavoz', label: 'Altavoz / auricular' },
  { id: 'boton', label: 'Botones' },
  { id: 'placa', label: 'Placa / lógica' },
  { id: 'software', label: 'Software' },
  { id: 'humedad', label: 'Daño por humedad' },
];

export function componentLabel(id: string): string {
  return DIAGNOSIS_COMPONENTS.find((c) => c.id === id)?.label ?? id;
}

export function emptyDiagnosis(technician = ''): DiagnosisDraft {
  return {
    technician,
    components: [],
    observations: '',
    photos: [],
    media: [],
    videoUrl: null,
    budgetItems: [],
    shareToken: null,
    approvalStatus: 'borrador',
    sentAt: null,
    decidedAt: null,
    rejectionReason: null,
    symptomId: null,
    checksDone: [],
    findingId: null,
    confidence: null,
    serviceRecommendation: null,
    safetyChecksDone: [],
    carMode: null,
  };
}

export function budgetTotals(items: BudgetItem[]): {
  repuestos: number;
  manoObra: number;
  total: number;
  cost: number;
  margin: number;
} {
  const repuestos = items.filter((i) => i.kind === 'repuesto').reduce((s, i) => s + (i.amount || 0), 0);
  const manoObra = items.filter((i) => i.kind === 'mano_obra').reduce((s, i) => s + (i.amount || 0), 0);
  const cost = items
    .filter((i) => i.kind === 'repuesto')
    .reduce((s, i) => s + (i.unitCost ?? 0), 0);
  const total = repuestos + manoObra;
  const margin = total - cost;
  return { repuestos, manoObra, total, cost, margin };
}
