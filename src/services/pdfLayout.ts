import type { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  PDF_BRAND,
  detectImageFormat,
  loadReparatechLogoForPdf,
} from '../lib/pdfBranding';
import type { PdfClauseBlock } from '../lib/pdfClauses';
import type { WorkshopSettings } from '../types/workshop';

export const PDF_MARGIN = 14;
export const PDF_FOOTER_RESERVE = 16;
export const PDF_CONTENT_BOTTOM_PAD = 4;

type DocWithTable = jsPDF & { lastAutoTable?: { finalY: number } };

export interface PdfDocumentMeta {
  orderNumber: string;
  completedAt: string;
  documentTitle?: string;
}

export interface PdfSummaryStrip {
  clientName: string;
  deviceLine: string;
  faultPreview: string;
}

let cachedReparatechLogo: string | null | undefined;

export async function getReparatechLogo(): Promise<string | null> {
  if (cachedReparatechLogo !== undefined) return cachedReparatechLogo;
  cachedReparatechLogo = await loadReparatechLogoForPdf();
  return cachedReparatechLogo;
}

export function pageWidth(doc: jsPDF): number {
  return doc.internal.pageSize.getWidth();
}

export function pageHeight(doc: jsPDF): number {
  return doc.internal.pageSize.getHeight();
}

export function contentBottomY(doc: jsPDF): number {
  return pageHeight(doc) - PDF_FOOTER_RESERVE;
}

export function tableFinalY(doc: jsPDF, fallback: number): number {
  return (doc as DocWithTable).lastAutoTable?.finalY ?? fallback;
}

function formatActaDate(iso: string): string {
  return new Date(iso).toLocaleString('es-CO', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Banda superior índigo con marca ReparaTech alineada a la derecha */
function drawTopBrandBand(doc: jsPDF, reparatechLogo: string | null): number {
  const w = pageWidth(doc);
  const m = PDF_MARGIN;
  const bandH = 9;

  doc.setFillColor(...PDF_BRAND.indigoDark);
  doc.rect(0, 0, w, bandH, 'F');
  doc.setFillColor(...PDF_BRAND.indigo);
  doc.rect(0, bandH - 1.5, w, 1.5, 'F');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(224, 231, 255);
  doc.text('DOCUMENTO OFICIAL DE RECEPCIÓN', m, 5.5);

  const logoSize = 6.5;
  const brandLabel = 'ReparaTech PRO';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  const labelW = doc.getTextWidth(brandLabel);
  const blockW = logoSize + 2 + labelW;
  const blockX = w - m - blockW;

  if (reparatechLogo) {
    try {
      doc.addImage(reparatechLogo, 'PNG', blockX, 1.2, logoSize, logoSize);
    } catch {
      /* skip */
    }
  }

  doc.setTextColor(...PDF_BRAND.white);
  doc.text(brandLabel, blockX + logoSize + 2, 5.2);

  return bandH;
}

/** Encabezado membrete — taller destacado + bloque de orden */
export function drawActaMainHeader(
  doc: jsPDF,
  workshop: WorkshopSettings,
  meta: PdfDocumentMeta,
  reparatechLogo: string | null,
): number {
  const m = PDF_MARGIN;
  const w = pageWidth(doc);
  const contentTop = drawTopBrandBand(doc, reparatechLogo) + 5;

  const rightColW = 54;
  const gap = 5;
  const leftPanelW = w - m * 2 - rightColW - gap;
  const leftX = m;
  const rightX = leftX + leftPanelW + gap;
  const panelH = 36;

  // —— Panel taller (izquierda, protagonista) ——
  doc.setFillColor(...PDF_BRAND.indigoLight);
  doc.setDrawColor(...PDF_BRAND.indigo);
  doc.setLineWidth(0.35);
  doc.roundedRect(leftX, contentTop, leftPanelW, panelH, 2.5, 2.5, 'FD');

  doc.setFillColor(...PDF_BRAND.indigo);
  doc.roundedRect(leftX, contentTop, 3.2, panelH, 2.5, 0, 'F');
  doc.rect(leftX + 1.6, contentTop, 1.6, panelH, 'F');

  const padL = 7;
  let innerX = leftX + padL;
  let innerY = contentTop + 7;
  const textMaxW = leftPanelW - padL - 4;
  const wsLogoSize = 16;

  if (workshop.logoDataUrl) {
    try {
      const fmt = detectImageFormat(workshop.logoDataUrl);
      doc.addImage(workshop.logoDataUrl, fmt, innerX, contentTop + 6, wsLogoSize, wsLogoSize);
      innerX += wsLogoSize + 4;
    } catch {
      /* sin logo */
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(...PDF_BRAND.indigoDark);
  const nameLines = doc.splitTextToSize(workshop.name.toUpperCase(), textMaxW - (innerX - leftX - padL));
  doc.text(nameLines, innerX, innerY);
  innerY += nameLines.length * 5.2 + 1;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(...PDF_BRAND.indigo);
  doc.text('CENTRO DE SERVICIO TÉCNICO', innerX, innerY);
  innerY += 5;

  doc.setDrawColor(...PDF_BRAND.indigo);
  doc.setLineWidth(0.2);
  doc.line(leftX + padL, innerY, leftX + leftPanelW - 4, innerY);
  innerY += 4;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...PDF_BRAND.slate700);

  const contactRows: [string, string][] = [];
  if (workshop.nit) contactRows.push(['NIT', workshop.nit]);
  if (workshop.phone) contactRows.push(['Teléfono', workshop.phone]);
  if (workshop.whatsapp) contactRows.push(['WhatsApp', workshop.whatsapp]);
  if (workshop.email) contactRows.push(['Correo', workshop.email]);
  if (workshop.address) contactRows.push(['Dirección', workshop.address]);

  const colMid = leftX + padL + leftPanelW * 0.38;
  contactRows.forEach((row, i) => {
    const rowY = innerY + i * 4.2;
    if (rowY > contentTop + panelH - 3) return;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...PDF_BRAND.slate600);
    doc.text(`${row[0]}:`, leftX + padL, rowY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...PDF_BRAND.slate900);
    const valLines = doc.splitTextToSize(row[1], leftX + leftPanelW - colMid - 3);
    doc.text(valLines, colMid, rowY);
  });

  // —— Bloque orden (derecha, contraste oscuro) ——
  doc.setFillColor(...PDF_BRAND.indigoDark);
  doc.roundedRect(rightX, contentTop, rightColW, panelH, 2.5, 2.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(199, 210, 254);
  doc.text(meta.documentTitle ?? 'ACTA DE RECEPCIÓN', rightX + rightColW / 2, contentTop + 8, {
    align: 'center',
  });

  doc.setFontSize(16);
  doc.setTextColor(...PDF_BRAND.white);
  doc.text(`#${meta.orderNumber}`, rightX + rightColW / 2, contentTop + 18, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(224, 231, 255);
  const fecha = formatActaDate(meta.completedAt);
  const fechaLines = doc.splitTextToSize(fecha, rightColW - 8);
  doc.text(fechaLines, rightX + rightColW / 2, contentTop + 25, { align: 'center' });

  doc.setFontSize(6.5);
  doc.setTextColor(165, 180, 252);
  doc.text('Documento con validez de constancia', rightX + rightColW / 2, contentTop + panelH - 5, {
    align: 'center',
  });

  const headerBottom = contentTop + panelH;
  doc.setDrawColor(...PDF_BRAND.slate200);
  doc.setLineWidth(0.4);
  doc.line(m, headerBottom + 4, w - m, headerBottom + 4);

  return headerBottom + 9;
}

/** Franja resumen bajo el membrete */
export function drawOrderSummaryStrip(doc: jsPDF, y: number, summary: PdfSummaryStrip): number {
  const m = PDF_MARGIN;
  const w = pageWidth(doc);
  const innerW = w - m * 2;
  const stripH = 14;

  doc.setFillColor(...PDF_BRAND.slate50);
  doc.setDrawColor(...PDF_BRAND.slate200);
  doc.setLineWidth(0.25);
  doc.roundedRect(m, y, innerW, stripH, 2, 2, 'FD');

  const cols = 3;
  const colW = innerW / cols;

  const cells: { label: string; value: string }[] = [
    { label: 'CLIENTE', value: summary.clientName || '—' },
    { label: 'EQUIPO', value: summary.deviceLine || '—' },
    { label: 'FALLA REPORTADA', value: summary.faultPreview || '—' },
  ];

  cells.forEach((cell, i) => {
    const cx = m + colW * i + 4;
    if (i > 0) {
      doc.setDrawColor(...PDF_BRAND.slate200);
      doc.setLineWidth(0.15);
      doc.line(m + colW * i, y + 2, m + colW * i, y + stripH - 2);
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6);
    doc.setTextColor(...PDF_BRAND.indigo);
    doc.text(cell.label, cx, y + 5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...PDF_BRAND.slate900);
    const lines = doc.splitTextToSize(cell.value, colW - 8);
    doc.text(lines.slice(0, 2), cx, y + 9.5);
  });

  return y + stripH + 7;
}

/** Encabezado compacto en páginas siguientes */
export function drawActaCompactHeader(
  doc: jsPDF,
  workshop: WorkshopSettings,
  meta: PdfDocumentMeta,
  reparatechLogo: string | null,
): number {
  const m = PDF_MARGIN;
  const w = pageWidth(doc);
  const bandH = 7;

  doc.setFillColor(...PDF_BRAND.indigoDark);
  doc.rect(0, 0, w, bandH, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...PDF_BRAND.white);
  doc.text(workshop.name.toUpperCase(), m, 4.8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(199, 210, 254);
  doc.text(`Orden #${meta.orderNumber}`, w - m, 4.8, { align: 'right' });

  const logoSize = 5;
  if (reparatechLogo) {
    try {
      doc.addImage(reparatechLogo, 'PNG', w - m - logoSize - 28, 1, logoSize, logoSize);
    } catch {
      /* skip */
    }
  }

  doc.setDrawColor(...PDF_BRAND.slate200);
  doc.setLineWidth(0.25);
  doc.line(m, bandH + 3, w - m, bandH + 3);

  return bandH + 8;
}

export function drawSectionTitle(doc: jsPDF, title: string, y: number): number {
  const m = PDF_MARGIN;
  const barW = pageWidth(doc) - m * 2;
  const barH = 7;

  doc.setFillColor(...PDF_BRAND.indigoLight);
  doc.setDrawColor(...PDF_BRAND.slate200);
  doc.setLineWidth(0.2);
  doc.roundedRect(m, y - 4.5, barW, barH, 1.5, 1.5, 'FD');

  doc.setFillColor(...PDF_BRAND.indigo);
  doc.rect(m, y - 4.5, 2.8, barH, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...PDF_BRAND.indigoDark);
  doc.text(title, m + 6, y + 0.5);

  return y + 6;
}

export function drawHighlightBox(doc: jsPDF, text: string, y: number): number {
  const m = PDF_MARGIN;
  const maxW = pageWidth(doc) - m * 2 - 8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const lines = doc.splitTextToSize(text, maxW);
  const boxH = lines.length * 4 + 8;

  doc.setFillColor(...PDF_BRAND.white);
  doc.setDrawColor(...PDF_BRAND.indigo);
  doc.setLineWidth(0.35);
  doc.roundedRect(m, y, pageWidth(doc) - m * 2, boxH, 2, 2, 'FD');
  doc.setFillColor(...PDF_BRAND.indigo);
  doc.rect(m, y, 2.5, boxH, 'F');

  doc.setTextColor(...PDF_BRAND.slate700);
  doc.text(lines, m + 6, y + 6);

  return y + boxH + 5;
}

export function drawBodyText(doc: jsPDF, text: string, y: number, size = 9): number {
  const m = PDF_MARGIN;
  const maxW = pageWidth(doc) - m * 2;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(size);
  doc.setTextColor(...PDF_BRAND.slate700);
  const lines = doc.splitTextToSize(text, maxW);
  doc.text(lines, m, y);
  return y + lines.length * (size * 0.42) + 3;
}

const KV_TABLE_OPTS = {
  theme: 'grid' as const,
  styles: {
    fontSize: 8.5,
    cellPadding: { top: 2.8, right: 3, bottom: 2.8, left: 3 },
    lineColor: [...PDF_BRAND.slate200] as [number, number, number],
    lineWidth: 0.2,
    textColor: [...PDF_BRAND.slate900] as [number, number, number],
    valign: 'middle' as const,
  },
  columnStyles: {
    0: {
      cellWidth: 38,
      fontStyle: 'bold' as const,
      fillColor: [...PDF_BRAND.indigoLight] as [number, number, number],
      textColor: [...PDF_BRAND.indigoDark] as [number, number, number],
    },
    1: { cellWidth: 'auto' as const },
  },
};

export function drawKeyValueTable(doc: jsPDF, startY: number, rows: [string, string][]): number {
  autoTable(doc, {
    startY,
    margin: { left: PDF_MARGIN, right: PDF_MARGIN },
    ...KV_TABLE_OPTS,
    body: rows,
  });
  return tableFinalY(doc, startY + 30) + 5;
}

/** Dos tablas lado a lado (cliente | equipo) */
export function drawDualKeyValueTables(
  doc: jsPDF,
  startY: number,
  leftTitle: string,
  leftRows: [string, string][],
  rightTitle: string,
  rightRows: [string, string][],
): number {
  const m = PDF_MARGIN;
  const w = pageWidth(doc);
  const gap = 5;
  const colW = (w - m * 2 - gap) / 2;

  autoTable(doc, {
    startY: startY + 5,
    margin: { left: m, right: w - m - colW },
    tableWidth: colW,
    ...KV_TABLE_OPTS,
    head: [[{ content: leftTitle, colSpan: 2 }]],
    headStyles: {
      fillColor: [...PDF_BRAND.indigoDark] as [number, number, number],
      textColor: [...PDF_BRAND.white] as [number, number, number],
      fontStyle: 'bold' as const,
      halign: 'left' as const,
      fontSize: 8,
    },
    body: leftRows,
  });
  const leftY = tableFinalY(doc, startY + 30);

  autoTable(doc, {
    startY: startY + 5,
    margin: { left: m + colW + gap, right: m },
    tableWidth: colW,
    ...KV_TABLE_OPTS,
    head: [[{ content: rightTitle, colSpan: 2 }]],
    headStyles: {
      fillColor: [...PDF_BRAND.indigoDark] as [number, number, number],
      textColor: [...PDF_BRAND.white] as [number, number, number],
      fontStyle: 'bold' as const,
      halign: 'left' as const,
      fontSize: 8,
    },
    body: rightRows,
  });
  const rightY = tableFinalY(doc, startY + 30);

  return Math.max(leftY, rightY) + 6;
}

export function drawStateTable(
  doc: jsPDF,
  startY: number,
  head: [string, string],
  body: [string, string][],
): number {
  autoTable(doc, {
    startY,
    margin: { left: PDF_MARGIN, right: PDF_MARGIN },
    head: [head],
    body,
    theme: 'striped',
    styles: {
      fontSize: 8.5,
      cellPadding: 2.8,
      lineColor: [...PDF_BRAND.slate200],
      lineWidth: 0.15,
    },
    headStyles: {
      fillColor: [...PDF_BRAND.indigoDark],
      textColor: [...PDF_BRAND.white],
      fontStyle: 'bold',
      halign: 'left',
    },
    alternateRowStyles: { fillColor: [...PDF_BRAND.indigoLight] },
    columnStyles: {
      0: { cellWidth: 72, fontStyle: 'bold', textColor: [...PDF_BRAND.slate700] },
      1: { cellWidth: 'auto' },
    },
  });
  return tableFinalY(doc, startY + 30) + 5;
}

/** Pie de página en todas las hojas */
export function stampActaFooters(
  doc: jsPDF,
  orderNumber: string,
  workshopName: string,
): void {
  const total = doc.getNumberOfPages();
  const w = pageWidth(doc);
  const h = pageHeight(doc);
  const m = PDF_MARGIN;

  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFillColor(...PDF_BRAND.slate50);
    doc.rect(0, h - PDF_FOOTER_RESERVE, w, PDF_FOOTER_RESERVE, 'F');
    doc.setDrawColor(...PDF_BRAND.slate200);
    doc.setLineWidth(0.2);
    doc.line(m, h - PDF_FOOTER_RESERVE + 1, w - m, h - PDF_FOOTER_RESERVE + 1);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...PDF_BRAND.indigoDark);
    doc.text(workshopName, m, h - 9);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...PDF_BRAND.slate600);
    doc.text(
      `ReparaTech PRO · Acta #${orderNumber}`,
      w / 2,
      h - 9,
      { align: 'center' },
    );
    doc.text(`Pág. ${i} / ${total}`, w - m, h - 9, { align: 'right' });
  }
}

export function ensureSpace(doc: jsPDF, y: number, needed: number): number {
  if (y + needed <= contentBottomY(doc)) return y;
  doc.addPage();
  return PDF_MARGIN + 8;
}

/** Tabla de cláusulas: número | materia | texto legal */
export function drawClausesTable(doc: jsPDF, startY: number, blocks: PdfClauseBlock[]): number {
  if (!blocks.length) return startY;

  const body = blocks.map((b, i) => [
    String(i + 1),
    b.title.trim() || 'Disposición general',
    b.body.trim() || b.title.trim(),
  ]);

  autoTable(doc, {
    startY,
    margin: { left: PDF_MARGIN, right: PDF_MARGIN },
    theme: 'grid',
    head: [['#', 'Materia', 'Texto']],
    body,
    styles: {
      fontSize: 7.2,
      cellPadding: { top: 2.5, right: 3, bottom: 2.5, left: 3 },
      lineColor: [...PDF_BRAND.slate200],
      lineWidth: 0.2,
      textColor: [...PDF_BRAND.slate700],
      valign: 'top',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [...PDF_BRAND.indigoDark],
      textColor: [...PDF_BRAND.white],
      fontStyle: 'bold',
      fontSize: 7.5,
      halign: 'left',
    },
    columnStyles: {
      0: { cellWidth: 8, fontStyle: 'bold', halign: 'center', textColor: [...PDF_BRAND.indigoDark] },
      1: {
        cellWidth: 34,
        fontStyle: 'bold',
        fillColor: [...PDF_BRAND.indigoLight],
        textColor: [...PDF_BRAND.indigoDark],
        fontSize: 6.8,
      },
      2: { cellWidth: 'auto', fontSize: 7.2 },
    },
    alternateRowStyles: { fillColor: [...PDF_BRAND.white] },
  });

  return tableFinalY(doc, startY + 40) + 4;
}
