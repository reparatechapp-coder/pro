// Categorías base + cualquier categoría personalizada que cree el taller.
export type DeviceType = 'celular' | 'tablet' | 'pc' | 'otros' | (string & {});

export type OrderStatus =
  | 'recepcion_incompleta'
  | 'recibido'
  | 'diagnostico'
  | 'esperando_aprobacion'
  | 'esperando_repuesto'
  | 'reparacion'
  | 'control_calidad'
  | 'listo'
  | 'entregado';

export type PaymentMethod =
  | 'efectivo'
  | 'transferencia'
  | 'tarjeta'
  | 'nequi'
  | 'daviplata';

export type AppView =
  | 'orden'
  | 'clientes'
  | 'activos'
  | 'plantillas'
  | 'ordenes'
  | 'tablero'
  | 'contabilidad'
  | 'inventario'
  | 'dashboard'
  | 'taller'
  | 'piloto'
  | 'movil';

export type OrderWorkspaceTab =
  | 'datos'
  | 'recepcion'
  | 'resumen'
  | 'diagnostico'
  | 'repuestos'
  | 'cobro'
  | 'muro'
  | 'chat';

export interface ServiceOrder {
  orderNumber: string;
  date: string;
  clientName: string;
  phone: string;
  document: string;
  email: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  deviceType: DeviceType;
  brand: string;
  model: string;
  imei: string;
  serial: string;
  color: string;
  storage: string;
  powersOn: boolean;
  accessories: string;
  physicalState: string;
  observations: string;
  declaredFault: string;
  repairWork: string;
  entryDate: string;
  deliveryDate: string;
  budget: number;
  deposit: number;
  surchargePercent: number;
  pattern: string;
  pin: string;
  /** Firma del cliente al aceptar presupuesto (pestaña Cobros, móvil). */
  budgetSignatureDataUrl?: string | null;
  /** Vínculo Supabase / local */
  customerId?: string;
  deviceId?: string;
  dbOrderId?: string;
  receptionCompleted?: boolean;
  receptionDurationSeconds?: number | null;
  feedbackRating?: number | null;
  /** Campos propios del perfil de negocio (placa, kilometraje, VIN, factura, motivo…). */
  profileData?: Record<string, string>;
}

export interface StatusStep {
  id: OrderStatus;
  label: string;
  description: string;
  color: 'green' | 'blue' | 'orange' | 'purple' | 'yellow';
}

export interface RepairTemplate {
  id: string;
  label: string;
  icon: string;
  repairWork: string;
  declaredFault?: string;
  budget?: number;
}

export interface AccessoryPreset {
  id: string;
  label: string;
  icon: string;
}

export interface BrandOption {
  id: string;
  label: string;
  emoji: string;
}
