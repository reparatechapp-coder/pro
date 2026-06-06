/** F38 — contrato de mantenimiento recurrente. */
export type MaintenanceInterval =
  | 'monthly'
  | 'bimonthly'
  | 'quarterly'
  | 'semiannual'
  | 'yearly'
  | 'custom';

export type MaintenanceContractStatus = 'active' | 'paused' | 'expired' | 'cancelled';

export interface MaintenanceContract {
  id: string;
  organization_id: string;
  customer_id: string;
  /** Equipo específico (opcional). */
  device_id: string | null;
  title: string;
  interval: MaintenanceInterval;
  /** Solo si interval === custom (días entre visitas). */
  custom_interval_days: number;
  /** Tarifa referencia por visita. */
  amount_per_visit: number;
  start_date: string;
  next_due_date: string;
  end_date: string | null;
  status: MaintenanceContractStatus;
  /** null = visitas ilimitadas. */
  visits_included: number | null;
  visits_completed: number;
  last_visit_at: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export type MaintenanceContractInput = Pick<
  MaintenanceContract,
  | 'customer_id'
  | 'device_id'
  | 'title'
  | 'interval'
  | 'custom_interval_days'
  | 'amount_per_visit'
  | 'start_date'
  | 'next_due_date'
  | 'end_date'
  | 'status'
  | 'visits_included'
  | 'notes'
>;

export const INTERVAL_LABELS: Record<MaintenanceInterval, string> = {
  monthly: 'Mensual',
  bimonthly: 'Bimestral',
  quarterly: 'Trimestral',
  semiannual: 'Semestral',
  yearly: 'Anual',
  custom: 'Personalizado (días)',
};
