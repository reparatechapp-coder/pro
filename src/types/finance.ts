import type { PaymentMethod } from './order';

/** Cobro registrado contra una orden (POS). */
export interface OrderPayment {
  id: string;
  organization_id: string;
  order_id: string;
  order_number: string;
  amount: number;
  method: PaymentMethod;
  note: string | null;
  created_by: string | null;
  created_at: string;
}

/** Turno de caja (apertura → cierre). */
export interface CashSession {
  id: string;
  organization_id: string;
  opened_at: string;
  closed_at: string | null;
  opening_float: number;
  closing_counted: number | null;
  expected_cash: number | null;
  difference: number | null;
  notes: string | null;
  opened_by: string | null;
}

export type CashMovementKind = 'ingreso' | 'egreso';

/** Movimiento manual o vinculado a un cobro en efectivo. */
export interface CashMovement {
  id: string;
  organization_id: string;
  session_id: string;
  kind: CashMovementKind;
  amount: number;
  reason: string;
  order_id: string | null;
  payment_id: string | null;
  created_at: string;
}

export interface MarginSummary {
  saleTotal: number;
  costTotal: number;
  margin: number;
  marginPercent: number;
}
