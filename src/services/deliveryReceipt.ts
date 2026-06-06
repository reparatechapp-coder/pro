import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { ServiceOrder } from '../types/order';
import type { WorkshopSettings } from '../types/workshop';
import { deviceLabel } from './whatsapp';
import { formatMoney } from '../lib/orderMoney';

export interface DeliveryReceiptInput {
  order: ServiceOrder;
  workshop: WorkshopSettings;
  token: string;
  /** URL pública del portal de entrega (la que codifica el QR). */
  portalLink: string;
  total: number;
}

async function qrDataUrl(text: string, size = 320): Promise<string> {
  return QRCode.toDataURL(text, {
    width: size,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: { dark: '#0f172a', light: '#ffffff' },
  });
}

/** Recibo de entrega en PDF (formato ticket A6) con QR para reclamar el equipo. */
export async function generateDeliveryReceiptPdf(input: DeliveryReceiptInput): Promise<Blob> {
  const { order, workshop, token, portalLink, total } = input;
  const doc = new jsPDF({ unit: 'mm', format: 'a6' });
  const W = doc.internal.pageSize.getWidth();
  const m = 8;
  let y = 10;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(workshop.name, W / 2, y, { align: 'center' });
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('RECIBO DE ENTREGA / RECLAMO', W / 2, y, { align: 'center' });
  y += 6;

  doc.setDrawColor(203, 213, 225);
  doc.line(m, y, W - m, y);
  y += 6;

  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'bold');
  doc.text(`Orden #${order.orderNumber}`, m, y);
  doc.setFont('helvetica', 'normal');
  y += 5;
  doc.text(`Cliente: ${order.clientName || '—'}`, m, y);
  y += 4.5;
  doc.text(`Equipo: ${deviceLabel(order)}`, m, y);
  y += 4.5;
  if (total > 0) {
    doc.setFont('helvetica', 'bold');
    doc.text(`Total: ${formatMoney(total)}`, m, y);
    doc.setFont('helvetica', 'normal');
    y += 5;
  }

  // —— QR ——
  const qr = await qrDataUrl(portalLink, 340);
  const qrSize = 42;
  const qrX = (W - qrSize) / 2;
  y += 2;
  try {
    doc.addImage(qr, 'PNG', qrX, y, qrSize, qrSize);
  } catch {
    /* skip */
  }
  y += qrSize + 4;

  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Escanea para confirmar la', W / 2, y, { align: 'center' });
  y += 3.6;
  doc.text('recepción de tu equipo', W / 2, y, { align: 'center' });
  y += 5;

  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text(`Código: ${token}`, W / 2, y, { align: 'center' });
  y += 5;

  if (workshop.defaultWarrantyDays > 0) {
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`Garantía del servicio: ${workshop.defaultWarrantyDays} días`, W / 2, y, {
      align: 'center',
    });
    y += 5;
  }

  doc.setDrawColor(203, 213, 225);
  doc.line(m, y, W - m, y);
  y += 4;
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text('Presenta este recibo para reclamar tu equipo · ReparaTech PRO', W / 2, y, {
    align: 'center',
  });

  return doc.output('blob');
}

/** Versión PNG del recibo (para enviar por WhatsApp/redes). */
export async function generateClaimQrPng(input: DeliveryReceiptInput): Promise<string> {
  const { order, workshop, token, portalLink, total } = input;
  const scale = 3;
  const w = 360 * scale;
  const h = 460 * scale;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas no disponible');

  ctx.scale(scale, scale);
  const cw = 360;

  // Fondo
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, cw, 460);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, cw, 64);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 18px Segoe UI, Arial, sans-serif';
  ctx.fillText(workshop.name.slice(0, 28), cw / 2, 30);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '11px Segoe UI, Arial, sans-serif';
  ctx.fillText('RECIBO DE ENTREGA / RECLAMO', cw / 2, 48);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 15px Segoe UI, Arial, sans-serif';
  ctx.fillText(`Orden #${order.orderNumber}`, cw / 2, 88);
  ctx.fillStyle = '#475569';
  ctx.font = '12px Segoe UI, Arial, sans-serif';
  ctx.fillText(`${order.clientName || '—'} · ${deviceLabel(order)}`.slice(0, 40), cw / 2, 106);

  // QR
  const qr = await qrDataUrl(portalLink, 200 * scale);
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('QR'));
    img.src = qr;
  });
  const qrS = 190;
  ctx.drawImage(img, (cw - qrS) / 2, 124, qrS, qrS);

  ctx.fillStyle = '#475569';
  ctx.font = '12px Segoe UI, Arial, sans-serif';
  ctx.fillText('Escanea para confirmar la recepción', cw / 2, 340);
  ctx.fillStyle = '#64748b';
  ctx.font = '11px Segoe UI, Arial, sans-serif';
  ctx.fillText(`Código: ${token}`, cw / 2, 360);

  if (total > 0) {
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14px Segoe UI, Arial, sans-serif';
    ctx.fillText(`Total: ${formatMoney(total)}`, cw / 2, 386);
  }
  if (workshop.defaultWarrantyDays > 0) {
    ctx.fillStyle = '#16a34a';
    ctx.font = 'bold 12px Segoe UI, Arial, sans-serif';
    ctx.fillText(`Garantía: ${workshop.defaultWarrantyDays} días`, cw / 2, 408);
  }

  ctx.fillStyle = '#94a3b8';
  ctx.font = '10px Segoe UI, Arial, sans-serif';
  ctx.fillText('Presenta este recibo para reclamar tu equipo', cw / 2, 436);
  ctx.fillText('ReparaTech PRO', cw / 2, 450);

  return canvas.toDataURL('image/png');
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  a.click();
}
