import { jsPDF } from 'jspdf';
import { BRAND_OPTIONS } from '../data/catalog';
import { resolvePdfClausesForActa } from '../lib/pdfClausesDefaults';
import { compressDataUrl } from '../lib/imageCompress';
import { PDF_BRAND, detectImageFormat } from '../lib/pdfBranding';
import type { BusinessProfile } from '../profiles/types';
import { isElectronicsCatalog, profileChecklist, profilePhotos } from '../profiles/catalog';
import { deviceShowsImeiField } from './deviceTypes';
import type { PhotoType } from '../types/database';
import type { ReceptionDraft } from '../types/reception';
import { CHECK_SLOTS, CONDITION_SLOTS } from '../types/reception';
import type { ServiceOrder } from '../types/order';
import type { WorkshopSettings } from '../types/workshop';
import {
  PDF_MARGIN,
  contentBottomY,
  drawActaCompactHeader,
  drawActaMainHeader,
  drawBodyText,
  drawClausesTable,
  drawDualKeyValueTables,
  drawHighlightBox,
  drawOrderSummaryStrip,
  drawSectionTitle,
  drawStateTable,
  ensureSpace,
  getReparatechLogo,
  pageWidth,
  stampActaFooters,
} from './pdfLayout';

export interface ReceptionPdfInput {
  order: ServiceOrder;
  draft: ReceptionDraft;
  workshop: WorkshopSettings;
  receptionistName: string;
  completedAt: string;
  /** perfil de negocio para etiquetas de checklist y fotos (opcional) */
  profile?: BusinessProfile;
}

function brandLabel(id: string): string {
  return BRAND_OPTIONS.find((b) => b.id === id)?.label ?? id;
}

function okLabel(v: boolean): string {
  return v ? 'OK' : 'No verificado';
}

function conditionLabel(v: string | null): string {
  if (!v) return '—';
  return v.charAt(0).toUpperCase() + v.slice(1);
}

function startContinuationPage(
  doc: jsPDF,
  workshop: WorkshopSettings,
  meta: { orderNumber: string; completedAt: string },
  reparatechLogo: string | null,
): number {
  doc.addPage();
  return drawActaCompactHeader(doc, workshop, meta, reparatechLogo);
}

export async function generateReceptionPdf(input: ReceptionPdfInput): Promise<Blob> {
  const { order, draft, workshop, receptionistName, completedAt, profile } = input;
  const doc = new jsPDF({ unit: 'mm', format: 'letter' });
  const margin = PDF_MARGIN;
  const pageW = pageWidth(doc);
  const meta = { orderNumber: order.orderNumber, completedAt: completedAt || order.date };

  const reparatechLogo = await getReparatechLogo();
  let y = drawActaMainHeader(doc, workshop, meta, reparatechLogo);

  const deviceLine = [brandLabel(order.brand), order.model, order.color].filter(Boolean).join(' · ') || '—';
  const faultRaw = order.declaredFault || 'Sin descripción registrada';
  const showImei =
    !profile || !isElectronicsCatalog(profile) || deviceShowsImeiField(order.deviceType);
  const equipmentRows: [string, string][] = [
    ['Marca', brandLabel(order.brand) || '—'],
    ['Modelo', order.model || '—'],
    ['Color', order.color || '—'],
    ['Capacidad', order.storage || '—'],
  ];
  if (showImei) equipmentRows.push(['IMEI', order.imei || '—']);
  equipmentRows.push(
    ['N.º de serie', order.serial || '—'],
    ['¿Enciende?', order.powersOn ? 'Sí' : 'No'],
    ['Accesorios', order.accessories || '—'],
    ['Tipo', order.deviceType || '—'],
  );
  y = drawOrderSummaryStrip(doc, y, {
    clientName: order.clientName || '—',
    deviceLine,
    faultPreview: faultRaw.length > 72 ? `${faultRaw.slice(0, 69)}…` : faultRaw,
  });

  y = drawSectionTitle(doc, 'INFORMACIÓN DE LA ORDEN', y);
  y = drawDualKeyValueTables(
    doc,
    y,
    'DATOS DEL CLIENTE',
    [
      ['Nombre', order.clientName || '—'],
      ['Documento', order.document || '—'],
      ['Teléfono', order.phone || '—'],
      ['Correo', order.email || '—'],
    ],
    'DATOS DEL EQUIPO',
    equipmentRows,
  );

  y = ensureSpace(doc, y, 28);
  y = drawSectionTitle(doc, 'FALLA REPORTADA POR EL CLIENTE', y);
  y = drawHighlightBox(doc, faultRaw, y);

  // —— Estado físico ——
  y = ensureSpace(doc, y, 40);
  y = drawSectionTitle(doc, 'ESTADO FÍSICO AL RECIBIR', y);

  const cl = draft.checklist;
  const checklistDef = profile ? profileChecklist(profile, order.deviceType) : null;
  const checklistBody: [string, string][] = checklistDef
    ? [
        ...checklistDef.conditions
          .slice(0, CONDITION_SLOTS.length)
          .map((c, i): [string, string] => [c.label, conditionLabel(cl[CONDITION_SLOTS[i]])]),
        ...checklistDef.checks
          .slice(0, CHECK_SLOTS.length)
          .map((c, i): [string, string] => [c.label, okLabel(cl[CHECK_SLOTS[i]])]),
      ]
    : [
        ['Pantalla', conditionLabel(cl.screen_condition)],
        ['Marco', conditionLabel(cl.frame_condition)],
        ['Tapa', conditionLabel(cl.back_condition)],
        ['Cámaras', okLabel(cl.cameras_ok)],
        ['Botones', okLabel(cl.buttons_ok)],
        ['Micrófono', okLabel(cl.microphone_ok)],
        ['Altavoz', okLabel(cl.speaker_ok)],
        ['Face ID', okLabel(cl.face_id_ok)],
        ['Huella', okLabel(cl.fingerprint_ok)],
      ];

  y = drawStateTable(doc, y, ['Elemento', 'Estado'], checklistBody);

  if (cl.notes) {
    y = ensureSpace(doc, y, 20);
    y = drawSectionTitle(doc, 'NOTAS DE RECEPCIÓN', y);
    y = drawBodyText(doc, cl.notes, y);
  }

  // —— Página fotos ——
  y = startContinuationPage(doc, workshop, meta, reparatechLogo);
  y = drawSectionTitle(doc, 'EVIDENCIA FOTOGRÁFICA', y);
  y += 2;

  const photoW = (pageW - margin * 2 - 8) / 2;
  const photoH = 52;
  const labelH = 5;
  const cellGap = 10;
  let col = 0;
  let rowY = y;

  const pdfPhotos: { key: PhotoType; label: string }[] = profile
    ? profilePhotos(profile, order.deviceType).required.map((p) => ({
        key: p.key as PhotoType,
        label: p.label,
      }))
    : [
        { key: 'front', label: 'Frente' },
        { key: 'back', label: 'Atrás' },
        { key: 'left', label: 'Lateral izquierdo' },
        { key: 'right', label: 'Lateral derecho' },
      ];

  for (const { key: type, label } of pdfPhotos) {
    const needed = labelH + photoH + cellGap;
    if (rowY + needed > contentBottomY(doc)) {
      y = startContinuationPage(doc, workshop, meta, reparatechLogo);
      rowY = y;
      col = 0;
    }

    const x = margin + col * (photoW + 8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...PDF_BRAND.slate700);
    doc.text(label, x, rowY);

    const frameY = rowY + labelH;
    doc.setFillColor(...PDF_BRAND.slate50);
    doc.setDrawColor(...PDF_BRAND.slate200);
    doc.setLineWidth(0.25);
    doc.roundedRect(x, frameY, photoW, photoH, 1.5, 1.5, 'FD');

    const photo = draft.photos[type];
    if (photo?.data_url) {
      try {
        const compressed = await compressDataUrl(photo.data_url, 700, 0.78);
        const pad = 1.2;
        doc.addImage(
          compressed,
          'JPEG',
          x + pad,
          frameY + pad,
          photoW - pad * 2,
          photoH - pad * 2,
        );
      } catch {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...PDF_BRAND.slate400);
        doc.text('Imagen no disponible', x + photoW / 2, frameY + photoH / 2, { align: 'center' });
      }
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...PDF_BRAND.slate400);
      doc.text('Sin foto', x + photoW / 2, frameY + photoH / 2, { align: 'center' });
    }

    col++;
    if (col >= 2) {
      col = 0;
      rowY += labelH + photoH + cellGap;
    }
  }

  if (col === 1) rowY += labelH + photoH + cellGap;

  // —— Firmas y cláusulas ——
  y = startContinuationPage(doc, workshop, meta, reparatechLogo);
  y = drawSectionTitle(doc, 'FIRMAS Y CONSTANCIA', y);
  y += 4;

  const sigW = 78;
  const sigH = 30;
  const sigGap = 10;
  const sigBoxPad = 3;

  const drawSignatureBox = (
    boxX: number,
    boxY: number,
    title: string,
    dataUrl: string | null | undefined,
    caption: string,
  ) => {
    doc.setFillColor(...PDF_BRAND.white);
    doc.setDrawColor(...PDF_BRAND.slate200);
    doc.setLineWidth(0.3);
    doc.roundedRect(boxX, boxY, sigW, sigH + 14, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...PDF_BRAND.slate600);
    doc.text(title, boxX + sigBoxPad, boxY + 5);

    const innerY = boxY + 7;
    doc.setDrawColor(...PDF_BRAND.slate200);
    doc.setLineWidth(0.2);
    doc.line(boxX + sigBoxPad, innerY + sigH, boxX + sigW - sigBoxPad, innerY + sigH);

    if (dataUrl) {
      try {
        const fmt = detectImageFormat(dataUrl);
        doc.addImage(dataUrl, fmt, boxX + sigBoxPad, innerY, sigW - sigBoxPad * 2, sigH - 2);
      } catch {
        /* skip */
      }
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...PDF_BRAND.slate700);
    const capLines = doc.splitTextToSize(caption, sigW - sigBoxPad * 2);
    doc.text(capLines, boxX + sigW / 2, boxY + sigH + 11, { align: 'center' });
  };

  let clientSig = draft.signatureDataUrl;
  if (clientSig) {
    try {
      clientSig = await compressDataUrl(clientSig, 400, 0.9);
    } catch {
      /* usar original */
    }
  }

  let workshopSig = workshop.workshopSignatureDataUrl;
  if (workshopSig) {
    try {
      workshopSig = await compressDataUrl(workshopSig, 400, 0.9);
    } catch {
      /* usar original */
    }
  }

  drawSignatureBox(
    margin,
    y,
    'FIRMA DEL CLIENTE',
    clientSig,
    draft.signerName || order.clientName || '—',
  );
  drawSignatureBox(
    margin + sigW + sigGap,
    y,
    'FIRMA DEL TALLER',
    workshopSig,
    receptionistName || 'Recepcionista',
  );

  y += sigH + 22;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...PDF_BRAND.slate600);
  doc.text(
    `Fecha y hora de firma: ${new Date(completedAt).toLocaleString('es-CO')}`,
    margin,
    y,
  );
  y += 5;
  if (workshop.defaultWarrantyDays > 0) {
    doc.text(`Garantía informada al cliente: ${workshop.defaultWarrantyDays} días`, margin, y);
    y += 5;
  }

  const clauseBlocks = resolvePdfClausesForActa({
    workshop,
    orderNumber: order.orderNumber,
    completedAt: completedAt || order.date,
  });
  if (clauseBlocks.length) {
    y = ensureSpace(doc, y, 28);
    y = drawSectionTitle(doc, 'CLÁUSULAS Y AUTORIZACIONES', y);
    y += 1;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...PDF_BRAND.slate600);
    doc.text(
      'El cliente declara haber leído y aceptado las siguientes disposiciones al firmar este documento (Ley 1480 de 2011 y Ley 1581 de 2012, Colombia).',
      margin,
      y,
      { maxWidth: pageW - margin * 2 },
    );
    y += 8;
    drawClausesTable(doc, y, clauseBlocks);
  }

  stampActaFooters(doc, order.orderNumber, workshop.name);

  return doc.output('blob');
}

export function downloadPdfBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function printPdfBlob(blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const w = window.open(url, '_blank');
  if (w) w.onload = () => w.print();
}
