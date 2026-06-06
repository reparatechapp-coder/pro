import type { RepairOrderStatus } from './database';

/** Acción automática al entrar en un estado (F21). */
export interface StatusMacro {
  id: string;
  /** Estado al que llega la orden */
  onStatus: RepairOrderStatus;
  /** Abrir WhatsApp con plantilla de estado (si hay teléfono) */
  sendWhatsApp?: boolean;
  /** Nota interna en auditoría */
  internalNote?: string;
}

export const DEFAULT_STATUS_MACROS: StatusMacro[] = [
  { id: 'm-listo', onStatus: 'listo', sendWhatsApp: true, internalNote: 'Cliente notificado — listo para recoger' },
  { id: 'm-diag', onStatus: 'diagnostico', internalNote: 'Iniciar diagnóstico técnico' },
];
