import { defaultPdfClausesSerialized } from '../lib/pdfClausesDefaults';
import type { StatusMacro } from './macros';
import { DEFAULT_STATUS_MACROS } from './macros';
import type { WorkshopCurrencyCode } from './currency';

export interface WorkshopSettings {
  name: string;
  nit: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  defaultWarrantyDays: number;
  pdfClauses: string;
  logoDataUrl?: string;
  workshopSignatureDataUrl?: string;
  /** Abrir WhatsApp al cambiar estado (tablero y control de orden). */
  autoWhatsAppOnStatus?: boolean;
  /** Tras entrega, abrir WhatsApp con link de encuesta CSAT (1–5 en portal). */
  autoCsatWhatsApp?: boolean;
  /** Nombres del equipo para asignar órdenes (tablero y muro técnico). */
  technicians?: string[];
  /** Días en estado listo antes de recordatorio de recogida (F47). */
  pickupReminderDays?: number;
  /** Cobro diario de bodegaje (COP) tras el plazo de recogida (F47). */
  storageFeePerDayCop?: number;
  /** Macros al cambiar estado (F21). */
  statusMacros?: StatusMacro[];
  /** Vista compacta para monitores grandes (F25). */
  compactUi?: boolean;
  /** Moneda del taller (F29). */
  currencyCode?: WorkshopCurrencyCode;
  /** Locale Intl opcional (ej. es-CO). */
  localeId?: string;
  /** IVA / impuesto % de referencia en cotizaciones (F29). */
  defaultTaxPercent?: number;
}

/** Plantilla legal completa (variables {{…}} se resuelven al generar el PDF). */
export const DEFAULT_PDF_CLAUSES = defaultPdfClausesSerialized();

export const DEFAULT_WORKSHOP: WorkshopSettings = {
  name: 'Mi Taller ReparaTech',
  nit: '900.000.000-0',
  phone: '300 000 0000',
  whatsapp: '300 000 0000',
  email: 'contacto@taller.com',
  address: 'Colombia',
  defaultWarrantyDays: 30,
  pdfClauses: DEFAULT_PDF_CLAUSES,
  autoWhatsAppOnStatus: true,
  autoCsatWhatsApp: true,
  technicians: [],
  pickupReminderDays: 15,
  storageFeePerDayCop: 0,
  statusMacros: DEFAULT_STATUS_MACROS,
  compactUi: false,
  currencyCode: 'COP',
  localeId: 'es-CO',
  defaultTaxPercent: 0,
};
