import { useState } from 'react';
import { logOrderEvent } from '../../services/audit';
import { loadWorkshopSettings } from '../../services/workshopSettings';
import { generateReceptionPdf, downloadPdfBlob, printPdfBlob } from '../../services/receptionPdf';
import { buildWhatsAppMessage, openWhatsApp, type WhatsAppTemplate } from '../../services/whatsapp';
import { validateReceptionFinalize } from '../../lib/receptionValidation';
import { useActiveProfile } from '../../profiles';
import { receptionSpec } from '../../profiles/catalog';
import type { Organization } from '../../types/database';
import type { ReceptionDraft } from '../../types/reception';
import type { ServiceOrder } from '../../types/order';

interface Props {
  order: ServiceOrder;
  draft: ReceptionDraft;
  organization: Organization | null;
  orgId: string;
  userId: string | null;
  receptionistName: string;
  completedAt: string | null | undefined;
  onToast: (msg: string) => void;
}

export function ReceptionActions({
  order,
  draft,
  organization,
  orgId,
  userId,
  receptionistName,
  completedAt,
  onToast,
}: Props) {
  const [busy, setBusy] = useState(false);
  const profile = useActiveProfile();
  const spec = receptionSpec(profile, order.deviceType);

  const canPdf = validateReceptionFinalize(
    draft,
    { customerName: order.clientName, failure: order.declaredFault },
    spec,
  ).ok;

  async function handlePdf(mode: 'download' | 'print') {
    if (!canPdf) {
      onToast('Completa la recepción antes de generar el PDF');
      return;
    }
    if (!order.dbOrderId) {
      onToast('Guarda la orden en base de datos primero');
      return;
    }
    setBusy(true);
    try {
      const workshop = await loadWorkshopSettings(organization);
      const blob = await generateReceptionPdf({
        order,
        draft,
        workshop,
        receptionistName,
        completedAt: completedAt ?? new Date().toISOString(),
        profile,
      });
      const name = `acta-recepcion-${order.orderNumber}.pdf`;
      if (mode === 'download') downloadPdfBlob(blob, name);
      else printPdfBlob(blob);

      await logOrderEvent({
        organizationId: orgId,
        orderId: order.dbOrderId,
        userId,
        eventType: 'PDF_GENERATED',
        description: mode === 'download' ? 'PDF descargado' : 'PDF enviado a impresión',
        metadata: { filename: name },
      });
      onToast(mode === 'download' ? 'PDF descargado' : 'PDF abierto para imprimir');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error al generar PDF');
    } finally {
      setBusy(false);
    }
  }

  async function handleWhatsApp(template: WhatsAppTemplate) {
    if (!order.phone.trim()) {
      onToast('Indica teléfono del cliente');
      return;
    }
    const msg = buildWhatsAppMessage(order, template);
    openWhatsApp(order.phone, msg);

    if (order.dbOrderId) {
      await logOrderEvent({
        organizationId: orgId,
        orderId: order.dbOrderId,
        userId,
        eventType: 'WHATSAPP_SENT',
        description: `Plantilla: ${template}`,
        metadata: { template },
      });
    }
    onToast('WhatsApp abierto');
  }

  return (
    <section className="rt-card p-4">
      <h3 className="rt-section-title mb-3">
        <span>📄</span> Acta PDF y WhatsApp
      </h3>

      <div className="mb-4 flex flex-wrap gap-2">
        <button
          type="button"
          className="rt-btn-primary text-sm"
          disabled={busy || !canPdf}
          onClick={() => handlePdf('download')}
        >
          Descargar PDF
        </button>
        <button
          type="button"
          className="rt-btn-blue text-sm"
          disabled={busy || !canPdf}
          onClick={() => handlePdf('print')}
        >
          Imprimir PDF
        </button>
      </div>

      {!canPdf && (
        <p className="mb-3 text-xs text-accent-orange">
          Finaliza la recepción (checklist, fotos obligatorias y firma) para habilitar el PDF.
        </p>
      )}

      <p className="mb-2 text-xs font-bold uppercase text-gray-500">WhatsApp (piloto wa.me)</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="rt-btn-secondary text-sm" onClick={() => handleWhatsApp('recibido')}>
          📱 Equipo recibido
        </button>
        <button type="button" className="rt-btn-secondary text-sm" onClick={() => handleWhatsApp('diagnostico')}>
          📱 Diagnóstico
        </button>
        <button type="button" className="rt-btn-secondary text-sm" onClick={() => handleWhatsApp('listo')}>
          📱 Equipo listo
        </button>
      </div>
    </section>
  );
}
