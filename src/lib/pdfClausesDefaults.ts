import { formatMoney } from './orderMoney';
import { parsePdfClauses, type PdfClauseBlock } from './pdfClauses';
import type { WorkshopSettings } from '../types/workshop';

/**
 * Plantilla legal para acta de recepción — talleres de reparación de equipos en Colombia.
 * Referencias: Ley 1480 de 2011 (Estatuto del Consumidor, arts. 7–12), Ley 1581 de 2012 (Habeas Data).
 * Variables {{…}} se sustituyen al generar el PDF según datos del taller y la orden.
 */
export const DEFAULT_PDF_CLAUSES_TEMPLATE = `NATURALEZA DEL DOCUMENTO: El presente documento constituye el acta de recepción de equipo N.º {{orderNumber}}, expedida por {{workshopName}} (NIT {{nit}}), con domicilio en {{address}}. Deja constancia del estado físico y funcional del equipo, de los accesorios entregados, de la falla reportada y de las evidencias fotográficas incorporadas, a la fecha y hora {{completedAt}}. La firma del cliente acredita la entrega voluntaria del bien en las condiciones aquí descritas.

AUTORIZACIÓN DE DIAGNÓSTICO Y MANIPULACIÓN TÉCNICA: El cliente autoriza de manera expresa al taller a manipular, encender, apagar, abrir, desensamblar, probar componentes y realizar las pruebas de diagnóstico que considere necesarias para identificar la falla. Esta autorización no obliga al cliente a aceptar cotización ni a autorizar la reparación; el taller informará el resultado del diagnóstico y el presupuesto antes de ejecutar trabajos con costo.

COTIZACIÓN, REPUESTOS Y APROBACIÓN PREVIA: Ningún trabajo, cambio de pieza o suministro adicional se ejecutará sin aprobación previa del cliente por el canal acordado (presencial, WhatsApp {{whatsapp}} o correo {{email}}). Los valores de repuestos, mano de obra y servicios adicionales serán informados por escrito. El cliente puede rechazar el presupuesto; en ese caso podrá retirar el equipo pagando, si aplica, únicamente el valor del diagnóstico previamente informado.

GARANTÍA DEL SERVICIO: La reparación efectivamente ejecutada y entregada al cliente tendrá garantía comercial de {{warrantyDays}} días calendario sobre la mano de obra y los repuestos nuevos instalados por el taller, contados desde la fecha de entrega del equipo reparado. Sin perjuicio de los derechos irrenunciables del consumidor conforme a la Ley 1480 de 2011, la garantía no cubre: daños por líquidos, humedad o corrosión posteriores; golpes, caídas o mal uso; intervención de terceros; fallas de software, cuentas o bloqueos de fábrica no relacionados con la reparación; ni componentes que no fueron sustituidos en esta orden. Para hacer efectiva la garantía el cliente debe presentar este acta, la factura o comprobante de pago y el equipo sin alteraciones.

PROTECCIÓN DE DATOS PERSONALES: En cumplimiento de la Ley 1581 de 2012 y normas complementarias, el cliente autoriza a {{workshopName}} a recolectar y tratar sus datos personales (nombre, documento, teléfono, correo, dirección, IMEI/serial y historial del servicio) con las finalidades de: (i) prestar el servicio técnico y notificar estados de la orden; (ii) facturación y obligaciones legales y tributarias; (iii) atención de garantías, PQR y comunicaciones relacionadas con el servicio. El titular puede conocer, actualizar, rectificar y solicitar la supresión de sus datos escribiendo a {{email}} o comunicándose al {{phone}}.

RESPALDO DE INFORMACIÓN Y CONTENIDO DEL EQUIPO: El cliente declara haber sido informado de que el taller no se responsabiliza por la pérdida, corrupción o borrado de archivos, contactos, fotografías, cuentas, contraseñas, licencias de software ni configuraciones almacenadas en el equipo durante diagnóstico, formateo o reparación. Es responsabilidad exclusiva del cliente realizar respaldo previo y retirar tarjetas SIM o de memoria si no forman parte del servicio autorizado.

RIESGOS INHERENTES Y ESTADO PREVIO: El cliente reconoce que equipos con daño por líquido, humedad, corrosión, intervención previa de terceros, bloqueo de cuenta (FRP/iCloud) o componentes faltantes pueden tener diagnóstico o reparación limitados. El taller informará hallazgos adicionales antes de continuar. Las fotografías y el checklist de esta acta documentan el estado al ingreso y prevalecen sobre reclamos posteriores por daños no registrados.

PLAZO DE RECOGIDA Y BODEGAJE: Una vez notificado el estado «Listo para entrega», el cliente dispone de {{pickupDays}} días calendario para retirar el equipo portando documento de identidad. {{storageClause}}

PROPIEDAD DEL EQUIPO Y ABANDONO: El cliente declara ser propietario legítimo del equipo o estar debidamente autorizado por el titular. El equipo permanece en custodia del taller exclusivamente para la prestación del servicio. El abandono injustificado por más de noventa (90) días calendario desde la última notificación fehaciente podrá dar lugar a las acciones permitidas por la ley y la política interna del taller, previo aviso al último contacto registrado.

ACEPTACIÓN Y CONSTANCIA: Con la firma registrada en este documento, el cliente manifiesta que leyó y comprendió las cláusulas anteriores, que la información suministrada es veraz, que el equipo se entrega en el estado descrito y fotografiado, y que acepta las condiciones de recepción, diagnóstico y garantía aquí establecidas.`;

export interface PdfClauseResolveContext {
  workshop: WorkshopSettings;
  orderNumber: string;
  completedAt: string;
}

function storageClauseText(workshop: WorkshopSettings): string {
  const fee = workshop.storageFeePerDayCop ?? 0;
  if (fee > 0) {
    return `Transcurrido dicho plazo sin retiro, podrá aplicarse un cargo de bodegaje de ${formatMoney(fee)} por día calendario hasta la entrega efectiva del equipo, sin perjuicio de continuar las gestiones de contacto al cliente.`;
  }
  return `Transcurrido dicho plazo sin retiro, el taller continuará las gestiones de contacto por los medios registrados. El cliente reconoce que el almacenamiento prolongado sin reclamar puede generar cargos o trámites adicionales conforme a la política interna del taller y la normativa aplicable.`;
}

function interpolateClauseTemplate(template: string, ctx: PdfClauseResolveContext): string {
  const { workshop, orderNumber, completedAt } = ctx;
  const fecha = new Date(completedAt).toLocaleString('es-CO', {
    dateStyle: 'long',
    timeStyle: 'short',
  });

  return template
    .replace(/\{\{workshopName\}\}/g, workshop.name || 'el taller')
    .replace(/\{\{nit\}\}/g, workshop.nit || '—')
    .replace(/\{\{address\}\}/g, workshop.address || '—')
    .replace(/\{\{phone\}\}/g, workshop.phone || '—')
    .replace(/\{\{whatsapp\}\}/g, workshop.whatsapp || workshop.phone || '—')
    .replace(/\{\{email\}\}/g, workshop.email || '—')
    .replace(/\{\{warrantyDays\}\}/g, String(workshop.defaultWarrantyDays > 0 ? workshop.defaultWarrantyDays : 30))
    .replace(/\{\{pickupDays\}\}/g, String(workshop.pickupReminderDays ?? 15))
    .replace(/\{\{orderNumber\}\}/g, orderNumber)
    .replace(/\{\{completedAt\}\}/g, fecha)
    .replace(/\{\{storageClause\}\}/g, storageClauseText(workshop));
}

/** Cláusulas listas para el PDF (plantilla + variables o texto personalizado del taller). */
export function resolvePdfClausesForActa(ctx: PdfClauseResolveContext): PdfClauseBlock[] {
  const raw = ctx.workshop.pdfClauses?.trim();
  const template = raw || DEFAULT_PDF_CLAUSES_TEMPLATE;
  const interpolated = interpolateClauseTemplate(template, ctx);
  const blocks = parsePdfClauses(interpolated);
  return blocks.length > 0 ? blocks : parsePdfClauses(DEFAULT_PDF_CLAUSES_TEMPLATE);
}

/** Texto serializado por defecto (para ajustes del taller y botón «Restaurar plantilla»). */
export function defaultPdfClausesSerialized(): string {
  return DEFAULT_PDF_CLAUSES_TEMPLATE;
}
