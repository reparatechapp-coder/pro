export type OrderEventType =
  | 'ORDER_CREATED'
  | 'CHECKLIST_COMPLETED'
  | 'PHOTO_ADDED'
  | 'SIGNATURE_CAPTURED'
  | 'RECEPTION_COMPLETED'
  | 'PDF_GENERATED'
  | 'WHATSAPP_SENT'
  | 'STATUS_CHANGED'
  | 'PAYMENT_RECORDED'
  | 'TECHNICIAN_ASSIGNED'
  | 'MACRO_NOTE';

export interface OrderEvent {
  id: string;
  organization_id: string;
  order_id: string;
  user_id: string | null;
  event_type: OrderEventType;
  description: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export const EVENT_LABELS: Record<OrderEventType, string> = {
  ORDER_CREATED: 'Orden creada',
  CHECKLIST_COMPLETED: 'Checklist completado',
  PHOTO_ADDED: 'Foto agregada',
  SIGNATURE_CAPTURED: 'Firma capturada',
  RECEPTION_COMPLETED: 'Recepción finalizada',
  PDF_GENERATED: 'PDF generado',
  WHATSAPP_SENT: 'WhatsApp enviado',
  STATUS_CHANGED: 'Estado cambiado',
  PAYMENT_RECORDED: 'Cobro registrado',
  TECHNICIAN_ASSIGNED: 'Técnico asignado',
  MACRO_NOTE: 'Nota automática (macro)',
};
