import QRCode from 'qrcode';
import { loadReparatechLogoForPdf } from './pdfBranding';

export interface LabelPayload {
  title: string;
  code: string;
  subtitle?: string;
  footer?: string;
}

/** Genera PNG QR del código (orden, SKU, etc.). */
export async function qrDataUrl(text: string, size = 160): Promise<string> {
  return QRCode.toDataURL(text, { width: size, margin: 1, errorCorrectionLevel: 'M' });
}

function buildLabelDocument(payload: LabelPayload, qr: string, logo: string | null): string {
  const logoImg = logo
    ? `<img class="label-card__logo" src="${logo}" alt="" width="18" height="18" />`
    : '';

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Etiqueta · ${escapeHtml(payload.code)}</title>
  <style>
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; }
    body {
      font-family: "Segoe UI", Tahoma, Arial, sans-serif;
      background: #e8edf4;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 14px;
      color: #0f172a;
    }
    .label-card {
      width: 58mm;
      max-width: calc(100vw - 28px);
      background: #fff;
      border: 1px solid #cbd5e1;
      border-radius: 10px;
      overflow: hidden;
      box-shadow:
        inset 0 1px 0 #fff,
        0 4px 14px rgba(15, 23, 42, 0.1);
    }
    .label-card__head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      padding: 6px 8px;
      background: linear-gradient(168deg, #312e81 0%, #4f46e5 55%, #4338ca 100%);
      color: #fff;
    }
    .label-card__brand {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 8px;
      font-weight: 800;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      line-height: 1;
    }
    .label-card__logo {
      display: block;
      width: 16px;
      height: 16px;
      border-radius: 4px;
      object-fit: contain;
    }
    .label-card__badge {
      font-size: 7px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      opacity: 0.92;
    }
    .label-card__body {
      padding: 8px 9px 9px;
    }
    .label-card__title {
      margin: 0;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: #312e81;
      line-height: 1.2;
    }
    .label-card__subtitle {
      margin: 3px 0 0;
      font-size: 9px;
      font-weight: 600;
      color: #475569;
      line-height: 1.25;
      word-break: break-word;
    }
    .label-card__qr {
      margin: 8px auto 6px;
      width: 34mm;
      height: 34mm;
      padding: 3px;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      background: #f8fafc;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .label-card__qr img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    .label-card__foot {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 8px;
      padding-top: 4px;
      border-top: 1px solid #e2e8f0;
    }
    .label-card__code {
      font-family: ui-monospace, "Cascadia Mono", Consolas, monospace;
      font-size: 12px;
      font-weight: 900;
      letter-spacing: 0.04em;
      color: #0f172a;
      line-height: 1;
    }
    .label-card__client {
      font-size: 8px;
      font-weight: 600;
      color: #64748b;
      text-align: right;
      line-height: 1.2;
      max-width: 48%;
      word-break: break-word;
    }
    .print-actions {
      display: flex;
      gap: 8px;
    }
    .print-btn {
      border: 1px solid #cbd5e1;
      background: linear-gradient(180deg, #fff 0%, #f1f5f9 100%);
      color: #334155;
      font-family: inherit;
      font-size: 12px;
      font-weight: 700;
      padding: 8px 16px;
      border-radius: 10px;
      cursor: pointer;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
    }
    .print-btn:hover { border-color: #94a3b8; }
    .print-btn--pri {
      background: linear-gradient(168deg, #4f46e5 0%, #3730a3 100%);
      border-color: #4338ca;
      color: #fff;
    }
    @media print {
      body {
        background: #fff;
        padding: 0;
        display: block;
        min-height: auto;
      }
      .no-print { display: none !important; }
      .label-card {
        width: 54mm;
        margin: 0;
        border-radius: 0;
        box-shadow: none;
        border: none;
      }
      @page { size: 58mm 40mm; margin: 2mm; }
    }
  </style>
</head>
<body>
  <article class="label-card" aria-label="Etiqueta de orden">
    <header class="label-card__head">
      <span class="label-card__brand">${logoImg} ReparaTech</span>
      <span class="label-card__badge">Etiqueta</span>
    </header>
    <div class="label-card__body">
      <h1 class="label-card__title">${escapeHtml(payload.title)}</h1>
      ${payload.subtitle ? `<p class="label-card__subtitle">${escapeHtml(payload.subtitle)}</p>` : ''}
      <div class="label-card__qr">
        <img src="${qr}" alt="Código QR ${escapeHtml(payload.code)}" />
      </div>
      <footer class="label-card__foot">
        <strong class="label-card__code">${escapeHtml(payload.code)}</strong>
        ${payload.footer ? `<span class="label-card__client">${escapeHtml(payload.footer)}</span>` : ''}
      </footer>
    </div>
  </article>
  <div class="print-actions no-print">
    <button type="button" class="print-btn print-btn--pri" onclick="window.print()">Imprimir</button>
    <button type="button" class="print-btn" onclick="window.close()">Cerrar</button>
  </div>
  <script>
    window.addEventListener('load', function () {
      window.setTimeout(function () { window.print(); }, 200);
    });
  </script>
</body>
</html>`;
}

/** Vista previa compacta + impresión etiqueta 58 mm (F45). */
export async function printBarcodeLabel(payload: LabelPayload): Promise<void> {
  const [qr, logo] = await Promise.all([
    qrDataUrl(payload.code, 220),
    loadReparatechLogoForPdf().catch(() => null),
  ]);

  const html = buildLabelDocument(payload, qr, logo);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  try {
    const w = 280;
    const h = 400;
    const features = [
      'noopener',
      'noreferrer',
      `width=${w}`,
      `height=${h}`,
      'menubar=no',
      'toolbar=no',
      'location=no',
      'status=no',
      'scrollbars=no',
    ].join(',');

    const opened = window.open(url, '_blank', features);
    if (!opened) {
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.click();
    }
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 120_000);
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
