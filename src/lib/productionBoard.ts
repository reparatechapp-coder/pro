import type { RepairOrder, RepairOrderStatus } from '../types/database';
import type { StageTimestampField } from './orderStageTimestamps';
import { buildElectroSecondVisitSnapshot, type ElectroSecondVisitSnapshot } from './electroVisits';
import { buildBiciTestRideSnapshot, type BiciTestRideSnapshot } from './biciTestRide';
import { buildCarRoadTestSnapshot, type CarRoadTestSnapshot } from './carRoadTest';
import { computeSlaState } from './sla';
import { isActive, orderValue } from './workboard';

export type ProductionStageId =
  | 'recibidos'
  | 'diagnostico'
  | 'aprobacion'
  | 'repuestos'
  | 'reparacion'
  | 'entrega';

export interface ProductionStageMeta {
  id: ProductionStageId;
  icon: string;
  label: string;
  statuses: RepairOrderStatus[];
}

export const PRODUCTION_STAGES: ProductionStageMeta[] = [
  { id: 'recibidos', icon: '📥', label: 'Recibidos', statuses: ['recepcion'] },
  { id: 'diagnostico', icon: '🔍', label: 'Diagnóstico', statuses: ['diagnostico'] },
  { id: 'aprobacion', icon: '💰', label: 'Aprobación', statuses: ['esperando_aprobacion'] },
  { id: 'repuestos', icon: '📦', label: 'Repuestos', statuses: ['esperando_repuesto'] },
  { id: 'reparacion', icon: '🔧', label: 'Reparación', statuses: ['en_reparacion', 'control_calidad'] },
  { id: 'entrega', icon: '✅', label: 'Entrega', statuses: ['listo'] },
];

export interface ProductionStageSnapshot {
  id: ProductionStageId;
  icon: string;
  label: string;
  count: number;
  value: number;
  slaBreached: number;
  /** Promedio de días en la etapa (desde entered_*_at). Null si no aplica o sin órdenes. */
  avgDaysInStage: number | null;
}

const STAGE_ENTERED_FIELD: Partial<Record<ProductionStageId, StageTimestampField>> = {
  diagnostico: 'entered_diagnosis_at',
  aprobacion: 'entered_approval_at',
  repuestos: 'entered_parts_at',
  reparacion: 'entered_repair_at',
  entrega: 'entered_ready_at',
};

function daysWaitingInStage(order: RepairOrder, field: StageTimestampField): number {
  const iso = order[field] ?? order.updated_at;
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return 0;
  return Math.max(0, (Date.now() - then) / 86_400_000);
}

function avgDaysInStage(orders: RepairOrder[], field: StageTimestampField): number | null {
  if (orders.length === 0) return null;
  const total = orders.reduce((s, o) => s + daysWaitingInStage(o, field), 0);
  return Math.round((total / orders.length) * 10) / 10;
}

export function formatAvgDaysWaiting(days: number): string {
  if (days <= 0) return 'hoy';
  if (days === 1) return '1 día';
  return `${days} días`;
}

export interface BudgetConversionSnapshot {
  sentCount: number;
  approvedCount: number;
  rejectedCount: number;
  pendingCount: number;
  ratePercent: number | null;
}

export interface ProductionBoardSnapshot {
  incompleteReception: { count: number; value: number; orderIds: string[] };
  stages: ProductionStageSnapshot[];
  totalRetained: number;
  conversion: BudgetConversionSnapshot;
  /** Solo perfil electrodomésticos — segundas visitas pendientes. */
  secondVisits: ElectroSecondVisitSnapshot | null;
  /** Taller vehículos — test ride pendiente en órdenes bici. */
  testRides: BiciTestRideSnapshot | null;
  /** Taller vehículos — prueba de ruta pendiente en carros. */
  roadTests: CarRoadTestSnapshot | null;
}

function isInCurrentMonth(iso: string | null | undefined): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

export function orderProductionStage(order: RepairOrder): ProductionStageId | null {
  if (!isActive(order) || order.status === 'recepcion_incompleta') return null;
  switch (order.status) {
    case 'recepcion':
      return 'recibidos';
    case 'diagnostico':
      return 'diagnostico';
    case 'esperando_aprobacion':
      return 'aprobacion';
    case 'esperando_repuesto':
      return 'repuestos';
    case 'en_reparacion':
    case 'control_calidad':
      return 'reparacion';
    case 'listo':
      return 'entrega';
    default:
      return null;
  }
}

export function statusesForProductionStage(stageId: ProductionStageId): RepairOrderStatus[] {
  return PRODUCTION_STAGES.find((s) => s.id === stageId)?.statuses ?? [];
}

export function buildBudgetConversion(orders: RepairOrder[]): BudgetConversionSnapshot {
  const sent = orders.filter((o) => isInCurrentMonth(o.diagnosis_sent_at));
  const sentCount = sent.length;
  const approvedCount = sent.filter((o) => o.approval_status === 'aprobado').length;
  const rejectedCount = sent.filter((o) => o.approval_status === 'rechazado').length;
  const pendingCount = Math.max(0, sentCount - approvedCount - rejectedCount);
  const ratePercent = sentCount > 0 ? Math.round((approvedCount / sentCount) * 100) : null;
  return { sentCount, approvedCount, rejectedCount, pendingCount, ratePercent };
}

export function buildProductionBoard(orders: RepairOrder[], profileId: string): ProductionBoardSnapshot {
  const active = orders.filter(isActive);
  const productionOrders = active.filter((o) => o.status !== 'recepcion_incompleta');

  const incomplete = active.filter((o) => o.status === 'recepcion_incompleta');

  const stages: ProductionStageSnapshot[] = PRODUCTION_STAGES.map((stage) => {
    const inStage = productionOrders.filter((o) => stage.statuses.includes(o.status));
    const slaBreached = inStage.filter((o) => computeSlaState(o, profileId)?.breached).length;
    const enteredField = STAGE_ENTERED_FIELD[stage.id];
    return {
      id: stage.id,
      icon: stage.icon,
      label: stage.label,
      count: inStage.length,
      value: inStage.reduce((s, o) => s + orderValue(o), 0),
      slaBreached,
      avgDaysInStage: enteredField ? avgDaysInStage(inStage, enteredField) : null,
    };
  });

  const totalRetained = productionOrders.reduce((s, o) => s + orderValue(o), 0);

  const secondVisits =
    profileId === 'electrodomesticos' ? buildElectroSecondVisitSnapshot(productionOrders) : null;

  const testRides =
    profileId === 'taller-vehiculos' ? buildBiciTestRideSnapshot(productionOrders) : null;

  const roadTests =
    profileId === 'taller-vehiculos' ? buildCarRoadTestSnapshot(productionOrders) : null;

  return {
    incompleteReception: {
      count: incomplete.length,
      value: incomplete.reduce((s, o) => s + orderValue(o), 0),
      orderIds: incomplete.map((o) => o.id),
    },
    stages,
    totalRetained,
    conversion: buildBudgetConversion(orders),
    secondVisits,
    testRides,
    roadTests,
  };
}

export function daysSinceSent(order: RepairOrder): number {
  if (!order.diagnosis_sent_at) return 0;
  const then = new Date(order.diagnosis_sent_at).getTime();
  if (Number.isNaN(then)) return 0;
  return Math.max(0, Math.floor((Date.now() - then) / 86_400_000));
}

export function formatSentAgo(days: number): string {
  if (days <= 0) return 'hoy';
  if (days === 1) return 'hace 1 día';
  return `hace ${days} días`;
}
