import type { ApprovalStatus, BudgetItem } from './diagnosis';

/** Dueño (1/cuenta) · Administrador (1) · Trabajador (máx. 3). */
export type UserRole = 'owner' | 'admin' | 'worker';

export type TeamInviteStatus = 'pending' | 'accepted' | 'revoked';

export interface TeamInvite {
  id: string;
  organization_id: string;
  email: string;
  name: string;
  role: Exclude<UserRole, 'owner'>;
  status: TeamInviteStatus;
  invite_code: string;
  created_by_uid: string;
  created_at: string;
  accepted_uid?: string | null;
  accepted_at?: string | null;
}
export type OrgPlan = 'basic' | 'pro' | 'workshop' | 'network';
import type { AssetLifecycleStatus } from './asset';

export type DeviceType = 'celular' | 'tablet' | 'pc' | 'otros';

export type RepairOrderStatus =
  | 'recepcion_incompleta'
  | 'recepcion'
  | 'diagnostico'
  | 'esperando_aprobacion'
  | 'esperando_repuesto'
  | 'en_reparacion'
  | 'control_calidad'
  | 'listo'
  | 'entregado';

export type OrderEventType =
  | 'ORDER_CREATED'
  | 'STATUS_CHANGED'
  | 'PHOTO_ADDED'
  | 'PDF_GENERATED'
  | 'WHATSAPP_SENT'
  | 'SIGNATURE_CAPTURED'
  | 'CUSTOMER_LINKED';

export type PhotoType = 'front' | 'back' | 'left' | 'right' | 'damage' | 'accessory' | 'imei';

export interface Organization {
  id: string;
  name: string;
  plan: OrgPlan;
  /** UID del dueño que registró el taller (bootstrap / recuperación de perfil). */
  created_by_uid?: string;
  /** Sector/perfil de negocio (id de BusinessProfile). Se elige al registrar. */
  sector?: string;
  nit?: string;
  phone?: string;
  whatsapp?: string;
  address?: string;
  created_at: string;
}

export interface Profile {
  id: string;
  organization_id: string;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface Customer {
  id: string;
  organization_id: string;
  /** Cuenta corporativa B2B (F27). */
  corporate_account_id?: string | null;
  name: string;
  document: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface Device {
  id: string;
  organization_id: string;
  customer_id: string;
  brand: string;
  model: string;
  imei: string;
  serial: string;
  device_type: DeviceType;
  /** Etiqueta interna del taller (F34). */
  asset_tag?: string;
  lifecycle_status?: AssetLifecycleStatus;
  warranty_until?: string | null;
  lifecycle_notes?: string;
  created_at: string;
  updated_at?: string;
}

export interface RepairOrder {
  id: string;
  organization_id: string;
  /** Sucursal que recibió la orden (F10). */
  branch_id?: string | null;
  customer_id: string;
  device_id: string | null;
  order_number: string;
  status: RepairOrderStatus;
  failure_reported: string;
  repair_description: string;
  physical_state: string;
  observations: string;
  estimated_cost: number;
  deposit: number;
  payment_method: string;
  accessories?: string;
  device_type?: string;
  device_brand?: string;
  device_model?: string;
  device_imei?: string;
  device_serial?: string;
  device_color?: string;
  device_storage?: string;
  device_powers_on?: boolean | null;
  /** Campos propios del perfil de negocio (placa, kilometraje, VIN, factura, motivo…). */
  profile_data?: Record<string, string> | null;
  pattern_code?: string;
  pin_code?: string;
  reception_completed_at?: string | null;
  reception_started_at?: string | null;
  reception_finished_at?: string | null;
  reception_duration_seconds?: number | null;
  feedback_rating?: number | null;
  feedback_comment?: string | null;
  diagnosis_technician?: string | null;
  diagnosis_components?: string[] | null;
  diagnosis_notes?: string | null;
  diagnosis_budget?: BudgetItem[] | null;
  diagnosis_total?: number | null;
  diagnosis_media?: string[] | null;
  diagnosis_video_url?: string | null;
  /** Enlace o evidencia de video corto en recepción (Drive, YouTube, etc.). */
  reception_video_url?: string | null;
  diagnosis_sent_at?: string | null;
  /** Diagnóstico guiado (Centro de diagnóstico v1). */
  diagnosis_symptom_id?: string | null;
  diagnosis_checks_done?: string[] | null;
  diagnosis_finding_id?: string | null;
  diagnosis_confidence?: number | null;
  /** Electro — recomendación técnica al cliente. */
  diagnosis_recommendation?: 'reparar' | 'reemplazar' | null;
  /** Electro — visitas a domicilio. */
  visit_required?: boolean | null;
  visit_completed?: boolean | null;
  visit_completed_at?: string | null;
  second_visit_required?: boolean | null;
  second_visit_scheduled_at?: string | null;
  second_visit_completed_at?: string | null;
  /** Bici — test ride como QC. */
  test_ride_required?: boolean | null;
  test_ride_completed?: boolean | null;
  test_ride_completed_at?: string | null;
  /** Carros — prueba de ruta como QC. */
  road_test_required?: boolean | null;
  road_test_completed?: boolean | null;
  road_test_completed_at?: string | null;
  diagnosis_safety_checks?: string[] | null;
  diagnosis_car_mode?: 'rapido' | 'falla' | null;
  share_token?: string | null;
  /** B3 — creación / rotación del enlace de portal. */
  share_token_created_at?: string | null;
  share_token_rotated_at?: string | null;
  /** B3 — telemetría portal cliente. */
  portal_opened_at?: string | null;
  portal_last_opened_at?: string | null;
  portal_approved_at?: string | null;
  portal_rejected_at?: string | null;
  approval_status?: ApprovalStatus | null;
  approval_decided_at?: string | null;
  rejection_reason?: string | null;
  delivered_confirmed_at?: string | null;
  delivery_signer?: string | null;
  assigned_technician?: string | null;
  /** Instrumentación — primera entrada a la etapa (no se sobrescribe). */
  entered_diagnosis_at?: string | null;
  entered_approval_at?: string | null;
  entered_parts_at?: string | null;
  entered_repair_at?: string | null;
  entered_ready_at?: string | null;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
}

export interface OrderNote {
  id: string;
  organization_id: string;
  order_id: string;
  author: string;
  text: string;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  sender: 'shop' | 'client';
  text: string;
  created_at: string;
}

export interface CustomerWithHistory extends Customer {
  devices: Device[];
  orders: RepairOrder[];
  score: CustomerScore;
}

export interface CustomerScore {
  grade: 'A+' | 'A' | 'B' | 'C' | 'D';
  ordersCount: number;
  deliveredCount: number;
  notPickedUp: number;
  warrantyClaims: number;
  label: string;
}

export type CustomerInput = Pick<
  Customer,
  'name' | 'document' | 'phone' | 'email' | 'address' | 'notes' | 'corporate_account_id'
>;

export type DeviceInput = Pick<
  Device,
  'brand' | 'model' | 'imei' | 'serial' | 'device_type' | 'asset_tag' | 'lifecycle_status' | 'warranty_until' | 'lifecycle_notes'
>;
