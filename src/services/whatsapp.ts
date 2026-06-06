import type { BusinessProfile } from '../profiles/types';
import type { ServiceOrder } from '../types/order';
import type { WorkshopSettings } from '../types/workshop';
import { formatMoney } from '../lib/orderMoney';

export type WhatsAppTemplate = 'recibido' | 'diagnostico' | 'listo';

export function formatWaPhone(phone: string): string {
  const d = phone.replace(/\D/g, '');
  if (d.length === 10) return `57${d}`;
  if (d.startsWith('57') && d.length >= 12) return d;
  return d;
}

export function deviceLabel(order: ServiceOrder, profile?: Pick<BusinessProfile, 'assetNoun'>): string {
  const brand = order.brand ? order.brand.charAt(0).toUpperCase() + order.brand.slice(1) : '';
  return [brand, order.model].filter(Boolean).join(' ') || profile?.assetNoun || 'Equipo';
}

export function buildWhatsAppMessage(order: ServiceOrder, template: WhatsAppTemplate): string {
  const name = order.clientName.trim() || 'Cliente';
  const equipo = deviceLabel(order);

  switch (template) {
    case 'recibido':
      return (
        `Hola ${name}.\n\n` +
        `Su equipo ${equipo} fue recibido correctamente.\n\n` +
        `Orden:\n#${order.orderNumber}\n\n` +
        `Estado:\nRECIBIDO`
      );
    case 'diagnostico':
      return (
        `Hola ${name}.\n\n` +
        `Se completó el diagnóstico de su ${equipo}.\n\n` +
        `Costo estimado:\n${formatMoney(order.budget)}\n\n` +
        `¿Autoriza la reparación? Responda por este medio.`
      );
    case 'listo':
      return (
        `Hola ${name}.\n\n` +
        `Su equipo ya está listo para entrega.\n\n` +
        `Horario:\n9:00 AM - 6:00 PM`
      );
    default:
      return `Hola ${name}. Orden #${order.orderNumber}`;
  }
}

export function openWhatsApp(phone: string, message: string): void {
  const wa = formatWaPhone(phone);
  const url = `https://wa.me/${wa}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

/** URL pública del portal de seguimiento/aprobación del cliente. */
export function portalUrl(token: string): string {
  const base = `${window.location.origin}${window.location.pathname}`.replace(/\/+$/, '');
  return `${base}/#/s/${token}`;
}

/** Mensaje de WhatsApp con diagnóstico + link de aprobación. */
export function buildApprovalMessage(order: ServiceOrder, token: string): string {
  const name = order.clientName.trim() || 'Cliente';
  const equipo = deviceLabel(order);
  return (
    `Hola ${name}.\n\n` +
    `Tu equipo ${equipo} ya fue diagnosticado.\n\n` +
    `Valor estimado:\n${formatMoney(order.budget)}\n\n` +
    `Revisa el diagnóstico y aprueba aquí:\n${portalUrl(token)}`
  );
}

/** Recordatorio amable cuando el presupuesto sigue pendiente (>48 h recomendado). */
export function buildApprovalReminderMessage(order: ServiceOrder, token: string): string {
  const name = order.clientName.trim() || 'Cliente';
  const equipo = deviceLabel(order);
  const link = token ? portalUrl(token) : '';
  const linkBlock = link ? `\n\n${link}` : '';
  return (
    `Hola ${name} 👋\n\n` +
    `Te escribimos para recordarte que tu presupuesto para el equipo ${equipo} ` +
    `sigue pendiente de aprobación.\n\n` +
    `Si deseas continuar con la reparación puedes aprobarlo desde el siguiente enlace:${linkBlock}\n\n` +
    `Quedamos atentos.`
  );
}

/** Mensaje de "listo para recoger" con el QR/portal de entrega. */
export function buildDeliveryMessage(order: ServiceOrder, token: string): string {
  const name = order.clientName.trim() || 'Cliente';
  const equipo = deviceLabel(order);
  return (
    `Hola ${name}.\n\n` +
    `Tu equipo ${equipo} ya está LISTO para entrega.\n\n` +
    `Al recogerlo confirma la recepción desde este enlace (o escanea el QR del recibo):\n${portalUrl(token)}\n\n` +
    `Orden #${order.orderNumber}`
  );
}

/** Recordatorio cuando el equipo lleva días listo y el cliente no lo recoge. */
export function buildPickupReminder(
  order: ServiceOrder,
  token?: string,
  days?: number,
  workshop?: WorkshopSettings,
): string {
  const name = order.clientName.trim() || 'Cliente';
  const equipo = deviceLabel(order);
  const tiempo = days && days > 0 ? ` (lleva ${days} día${days === 1 ? '' : 's'} listo)` : '';
  const link = token ? `\n\nConfirma tu recogida aquí:\n${portalUrl(token)}` : '';
  const threshold = workshop?.pickupReminderDays ?? 15;
  const fee = workshop?.storageFeePerDayCop ?? 0;
  const extraDays = days && days > threshold ? days - threshold : 0;
  const bodegaje =
    fee > 0 && extraDays > 0
      ? `\n\nBodegaje: ${extraDays} día${extraDays === 1 ? '' : 's'} adicional${extraDays === 1 ? '' : 'es'} × ${formatMoney(fee)} = ${formatMoney(extraDays * fee)} (aprox.).`
      : '';
  return (
    `Hola ${name}.\n\n` +
    `Te recordamos que tu ${equipo} (orden #${order.orderNumber}) ya está LISTO para entrega${tiempo}.\n\n` +
    `Por favor pasa a recogerlo en nuestro horario de atención.${bodegaje}${link}`
  );
}

/** Mensaje de seguimiento automático según el nuevo estado de la orden. */
export function buildStatusMessage(
  order: ServiceOrder,
  flowId: string,
  label: string,
  workshop?: WorkshopSettings,
  profile?: Pick<BusinessProfile, 'assetNoun' | 'terms'>,
): string {
  const name = order.clientName.trim() || 'Cliente';
  const equipo = deviceLabel(order, profile);
  switch (flowId) {
    case 'recepcion_incompleta':
      return (
        `Hola ${name}.\n\n` +
        `Registramos tu ${equipo} (orden #${order.orderNumber}).\n\n` +
        `Estamos completando el acta de recepción; te avisamos cuando quede listo el diagnóstico.`
      );
    case 'recepcion':
      return buildWhatsAppMessage(order, 'recibido');
    case 'diagnostico':
      return (
        `Hola ${name}.\n\n` +
        `Estamos revisando tu ${equipo} (orden #${order.orderNumber}).\n\n` +
        `Te enviaremos el diagnóstico y presupuesto muy pronto.`
      );
    case 'esperando_repuesto':
      return (
        `Hola ${name}.\n\n` +
        `Tu ${equipo} (orden #${order.orderNumber}) está esperando un repuesto.\n\n` +
        `Te avisamos apenas llegue para continuar la reparación.`
      );
    case 'en_reparacion':
      return (
        `Hola ${name}.\n\n` +
        `Buenas noticias: tu ${equipo} ya está EN REPARACIÓN.\n\n` +
        `Orden #${order.orderNumber}`
      );
    case 'control_calidad':
      return (
        `Hola ${name}.\n\n` +
        `Tu ${equipo} está en control de calidad. Casi listo para entrega.`
      );
    case 'listo':
      return buildWhatsAppMessage(order, 'listo');
    case 'entregado':
      return workshop
        ? buildWarrantyMessage(order, workshop, profile)
        : `Hola ${name}.\n\nTu ${equipo} (orden #${order.orderNumber}) fue entregado. ¡Gracias!`;
    default:
      return `Hola ${name}.\n\nTu ${equipo} (orden #${order.orderNumber}) avanzó a: ${label}.`;
  }
}

/** Mensaje con las condiciones de garantía, tras confirmar la entrega. */
export function buildCsatPortalMessage(order: ServiceOrder, portalToken: string, profile?: Pick<BusinessProfile, 'assetNoun'>): string {
  const name = order.clientName.trim() || 'Cliente';
  const equipo = deviceLabel(order, profile);
  return (
    `Hola ${name}.\n\n` +
    `Gracias por recoger tu ${equipo} (orden #${order.orderNumber}).\n\n` +
    `¿Nos calificas del 1 al 5? Abre tu portal y toca las estrellas:\n${portalUrl(portalToken)}`
  );
}

export function buildWarrantyMessage(
  order: ServiceOrder,
  workshop: WorkshopSettings,
  profile?: Pick<BusinessProfile, 'assetNoun'>,
): string {
  const name = order.clientName.trim() || 'Cliente';
  const equipo = deviceLabel(order, profile);
  const dias = workshop.defaultWarrantyDays > 0 ? `${workshop.defaultWarrantyDays} días` : 'según política del taller';
  const terminos = (workshop.pdfClauses || '')
    .split(/\n\n+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join('\n\n');
  return (
    `Hola ${name}.\n\n` +
    `Gracias por confiar en ${workshop.name}. Tu equipo ${equipo} (orden #${order.orderNumber}) fue entregado.\n\n` +
    `GARANTÍA DEL SERVICIO: ${dias}.\n\n` +
    `${terminos}\n\n` +
    `Conserva este mensaje como soporte de tu garantía.`
  );
}
