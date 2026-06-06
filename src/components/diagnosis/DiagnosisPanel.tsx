import { useEffect, useMemo, useRef, useState } from 'react';
import type { ServiceOrder } from '../../types/order';
import { compressImage, fileToDataUrl } from '../../lib/image';
import {
  budgetTotals,
  emptyDiagnosis,
  type BudgetItem,
  type DiagnosisDraft,
} from '../../types/diagnosis';
import { useActiveProfile } from '../../profiles';
import { loadDiagnosticPack } from '../../data/diagnosticTemplates';
import { profileComponents } from '../../profiles/catalog';
import { profileFinance } from '../../profiles/finance';
import { addOrderPartRequest } from '../../services/orderPartRequests';
import { setOrderStatus } from '../../services/orders';
import { statusFromFlowId } from '../../lib/orderFlow';
import {
  decideApproval,
  diagnosisFromOrder,
  newBudgetItem,
  rotateShareToken,
  saveDiagnosis,
  sendDiagnosisToClient,
  shortShareId,
} from '../../services/diagnosis';
import { getRepairOrder } from '../../services/orders';
import {
  buildApprovalMessage,
  buildDeliveryMessage,
  buildWarrantyMessage,
  openWhatsApp,
  portalUrl,
} from '../../services/whatsapp';
import { useAuth } from '../../context/AuthContext';
import { loadWorkshopSettings } from '../../services/workshopSettings';
import { DEFAULT_WORKSHOP, type WorkshopSettings } from '../../types/workshop';
import { ensureShareForDelivery } from '../../services/delivery';
import {
  downloadDataUrl,
  generateClaimQrPng,
  generateDeliveryReceiptPdf,
} from '../../services/deliveryReceipt';
import { downloadPdfBlob } from '../../services/receptionPdf';
import { formatStandardTimeHint, suggestStandardTime } from '../../lib/standardTimes';
import { FaultSuggestionPanel } from './FaultSuggestionPanel';
import { GuidedDiagnosisWizard } from './GuidedDiagnosisWizard';
import { BudgetEditor } from './BudgetEditor';
import { ElectroVisitPanel } from '../electro/ElectroVisitPanel';
import { ElectroServiceRecommendation } from '../electro/ElectroServiceRecommendation';
import { BiciWorkshopDiagnosis, biciBlocksSend } from '../bici/BiciWorkshopDiagnosis';
import { BiciTestRidePanel } from '../bici/BiciTestRidePanel';
import { CarroDiagnosisFlow, carBlocksSend } from '../carro/CarroDiagnosisFlow';
import { CarRoadTestPanel } from '../carro/CarRoadTestPanel';
import { activeVariant } from '../../profiles/catalog';
import type { RepairOrder } from '../../types/database';

const STATUS_BADGE: Record<DiagnosisDraft['approvalStatus'], { label: string; cls: string }> = {
  borrador: { label: 'Borrador', cls: 'bg-ink-100 text-ink-600' },
  enviado: { label: 'Esperando aprobación', cls: 'bg-amber-100 text-amber-700' },
  aprobado: { label: 'Aprobado por el cliente', cls: 'bg-emerald-100 text-emerald-700' },
  rechazado: { label: 'Rechazado por el cliente', cls: 'bg-rose-100 text-rose-700' },
};

interface Props {
  order: ServiceOrder;
  orgId: string;
  userId: string | null;
  technicianName: string;
  onToast: (msg: string) => void;
  onOrderSync?: (patch: Partial<ServiceOrder>) => void;
}

export function DiagnosisPanel({ order, orgId, userId, technicianName, onToast, onOrderSync }: Props) {
  const profile = useActiveProfile();
  const fin = profileFinance(profile);
  const categoryId = String(order.profileData?.category ?? order.deviceType ?? '');
  const dxPack = useMemo(() => loadDiagnosticPack(profile, categoryId), [profile, categoryId]);
  const workshopMode = dxPack.enabled && dxPack.uiMode === 'workshop';
  const dualMode = dxPack.enabled && dxPack.uiMode === 'dual';
  const guidedMode = dxPack.enabled && dxPack.uiMode === 'wizard';
  const isBiciVariant = useMemo(
    () => profile.id === 'taller-vehiculos' && activeVariant(profile, categoryId)?.id === 'bici',
    [profile, categoryId],
  );
  const isCarroVariant = useMemo(
    () => profile.id === 'taller-vehiculos' && activeVariant(profile, categoryId)?.id === 'carro',
    [profile, categoryId],
  );
  const isMotoVariant = useMemo(
    () => profile.id === 'taller-vehiculos' && activeVariant(profile, categoryId)?.id === 'moto',
    [profile, categoryId],
  );
  const { organization } = useAuth();
  const [diag, setDiag] = useState<DiagnosisDraft>(() => emptyDiagnosis(technicianName));
  const [repairOrder, setRepairOrder] = useState<RepairOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [workshop, setWorkshop] = useState<WorkshopSettings>(DEFAULT_WORKSHOP);
  const [delivToken, setDelivToken] = useState<string | null>(null);
  const [delivBusy, setDelivBusy] = useState(false);
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const MAX_MEDIA = 6;

  useEffect(() => {
    loadWorkshopSettings(organization).then(setWorkshop).catch(() => undefined);
  }, [organization]);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!order.dbOrderId) {
        setLoading(false);
        return;
      }
      try {
        const ro = await getRepairOrder(order.dbOrderId);
        if (alive && ro) {
          setRepairOrder(ro);
          const loaded = diagnosisFromOrder(ro, profile.id);
          setDiag(loaded.technician ? loaded : { ...loaded, technician: technicianName });
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [order.dbOrderId, technicianName, profile.id]);

  const totals = useMemo(() => budgetTotals(diag.budgetItems), [diag.budgetItems]);
  const stdTime = useMemo(
    () =>
      suggestStandardTime({
        declaredFault: order.declaredFault,
        repairWork: order.repairWork,
        deviceType: order.deviceType,
      }),
    [order.declaredFault, order.repairWork, order.deviceType],
  );
  const locked = diag.approvalStatus === 'enviado' || diag.approvalStatus === 'aprobado';

  function toggleComponent(id: string) {
    setDiag((p) => ({
      ...p,
      components: p.components.includes(id)
        ? p.components.filter((c) => c !== id)
        : [...p.components, id],
    }));
  }

  function patchItem(id: string, patch: Partial<BudgetItem>) {
    setDiag((p) => ({
      ...p,
      budgetItems: p.budgetItems.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    }));
  }

  function addItem(kind: BudgetItem['kind']) {
    setDiag((p) => ({ ...p, budgetItems: [...p.budgetItems, newBudgetItem(kind)] }));
  }

  function removeItem(id: string) {
    setDiag((p) => ({ ...p, budgetItems: p.budgetItems.filter((it) => it.id !== id) }));
  }

  async function pushToPartsQueue(it: BudgetItem) {
    if (!order.dbOrderId) {
      onToast('Guarda la orden en Datos primero');
      return;
    }
    if (it.kind !== 'repuesto') return;
    try {
      await addOrderPartRequest({
        organizationId: orgId,
        orderId: order.dbOrderId,
        orderNumber: order.orderNumber,
        label: it.label || fin.partsLabel,
        unitCost: it.unitCost ?? null,
      });
      if (order.status !== 'esperando_repuesto') {
        await setOrderStatus(order.dbOrderId, 'esperando_repuesto', {
          organizationId: orgId,
          userId,
          label: fin.partsLabel,
        });
        onOrderSync?.({ status: statusFromFlowId('esperando_repuesto') });
      }
      onToast(`${fin.partsLabel} en cola — pestaña Repuestos`);
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    }
  }

  async function addMedia(files: FileList | null) {
    if (!files || files.length === 0) return;
    const room = MAX_MEDIA - diag.media.length;
    if (room <= 0) {
      onToast(`Máximo ${MAX_MEDIA} imágenes de evidencia`);
      return;
    }
    const pick = Array.from(files).slice(0, room);
    const compressed = await Promise.all(
      pick.map(async (f) => compressImage(await fileToDataUrl(f), 1000, 0.6)),
    );
    setDiag((p) => ({ ...p, media: [...p.media, ...compressed] }));
  }

  function removeMedia(idx: number) {
    setDiag((p) => ({ ...p, media: p.media.filter((_, i) => i !== idx) }));
  }

  async function handleSave() {
    if (!order.dbOrderId) {
      onToast('Guarda primero la orden en la pestaña Datos');
      return;
    }
    setBusy(true);
    try {
      await saveDiagnosis(order.dbOrderId, diag, orgId, order.customerId ?? '', userId);
      const ro = await getRepairOrder(order.dbOrderId);
      if (ro) setRepairOrder(ro);
      onToast('Diagnóstico guardado');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error al guardar');
    } finally {
      setBusy(false);
    }
  }

  async function handleSend() {
    if (!order.dbOrderId) {
      onToast('Guarda primero la orden en la pestaña Datos');
      return;
    }
    if (workshopMode) {
      const block = biciBlocksSend(diag);
      if (block) {
        onToast(block);
        return;
      }
    } else if (dualMode) {
      const block = carBlocksSend(diag, dxPack);
      if (block) {
        onToast(block);
        return;
      }
    } else if (guidedMode) {
      if (!diag.symptomId) {
        onToast('Selecciona el síntoma en el Centro de diagnóstico');
        return;
      }
      if (!diag.findingId) {
        onToast('Registra el hallazgo principal');
        return;
      }
      if (!diag.confidence) {
        onToast('Indica el nivel de confianza del hallazgo');
        return;
      }
    } else if (diag.components.length === 0) {
      onToast('Marca al menos un componente afectado');
      return;
    }
    if (totals.total <= 0) {
      onToast('Agrega el presupuesto antes de enviar');
      return;
    }
    setBusy(true);
    try {
      const ro = await getRepairOrder(order.dbOrderId);
      if (!ro) throw new Error('Orden no encontrada');
      const token = await sendDiagnosisToClient(ro, diag, orgId, userId);
      setDiag((p) => ({ ...p, shareToken: token, approvalStatus: 'enviado', sentAt: new Date().toISOString() }));
      const msg = buildApprovalMessage({ ...order, budget: totals.total }, token);
      openWhatsApp(order.phone, msg);
      onToast('Enviado al cliente · WhatsApp abierto');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error al enviar');
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    if (!diag.shareToken) return;
    try {
      await navigator.clipboard.writeText(portalUrl(diag.shareToken));
      onToast('Link copiado');
    } catch {
      onToast(portalUrl(diag.shareToken));
    }
  }

  async function handleRotateLink() {
    if (!order.dbOrderId) {
      onToast('Guarda primero la orden en la pestaña Datos');
      return;
    }
    setBusy(true);
    try {
      const ro = await getRepairOrder(order.dbOrderId);
      if (!ro) throw new Error('Orden no encontrada');
      const newToken = await rotateShareToken(ro, orgId, userId);
      setDiag((p) => ({ ...p, shareToken: newToken }));
      onToast('Nuevo enlace generado. El enlace anterior ya no funciona.');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error al regenerar enlace');
    } finally {
      setBusy(false);
    }
  }

  async function simulateDecision(decision: 'aprobado' | 'rechazado') {
    if (!diag.shareToken) return;
    setBusy(true);
    try {
      await decideApproval(diag.shareToken, decision);
      setDiag((p) => ({ ...p, approvalStatus: decision, decidedAt: new Date().toISOString() }));
      onToast(decision === 'aprobado' ? 'Marcado como aprobado' : 'Marcado como rechazado');
    } finally {
      setBusy(false);
    }
  }

  async function generateReceipt(kind: 'pdf' | 'png') {
    if (!order.dbOrderId) {
      onToast('Guarda primero la orden en la pestaña Datos');
      return;
    }
    setDelivBusy(true);
    try {
      const ro = await getRepairOrder(order.dbOrderId);
      if (!ro) throw new Error('Orden no encontrada');
      const token = await ensureShareForDelivery(ro, orgId);
      setDelivToken(token);
      const input = {
        order: { ...order, budget: totals.total },
        workshop,
        token,
        portalLink: portalUrl(token),
        total: totals.total,
      };
      if (kind === 'pdf') {
        const blob = await generateDeliveryReceiptPdf(input);
        downloadPdfBlob(blob, `recibo-entrega-${order.orderNumber}.pdf`);
      } else {
        const png = await generateClaimQrPng(input);
        downloadDataUrl(png, `recibo-entrega-${order.orderNumber}.png`);
      }
      onToast('Recibo de entrega generado');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error al generar recibo');
    } finally {
      setDelivBusy(false);
    }
  }

  async function sendReadyWhatsApp() {
    if (!order.dbOrderId) {
      onToast('Guarda primero la orden en la pestaña Datos');
      return;
    }
    setDelivBusy(true);
    try {
      const ro = await getRepairOrder(order.dbOrderId);
      if (!ro) throw new Error('Orden no encontrada');
      const token = await ensureShareForDelivery(ro, orgId);
      setDelivToken(token);
      openWhatsApp(order.phone, buildDeliveryMessage({ ...order, budget: totals.total }, token));
      onToast('WhatsApp de entrega abierto');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    } finally {
      setDelivBusy(false);
    }
  }

  function sendWarrantyWhatsApp() {
    openWhatsApp(order.phone, buildWarrantyMessage({ ...order, budget: totals.total }, workshop));
    onToast('WhatsApp de garantía abierto');
  }

  if (loading) {
    return <div className="rt-card p-6 text-sm text-ink-500">Cargando diagnóstico…</div>;
  }

  const badge = STATUS_BADGE[diag.approvalStatus];

  return (
    <div className="space-y-4">
      {workshopMode ? (
        <BiciWorkshopDiagnosis
          order={order}
          diag={diag}
          setDiag={setDiag}
          locked={locked}
          pack={dxPack}
        />
      ) : dualMode ? (
        <CarroDiagnosisFlow
          order={order}
          diag={diag}
          setDiag={setDiag}
          locked={locked}
          pack={dxPack}
        />
      ) : guidedMode ? (
        <GuidedDiagnosisWizard
          order={order}
          orgId={orgId}
          diag={diag}
          setDiag={setDiag}
          locked={locked}
          pack={dxPack}
        />
      ) : (
        <>
          <FaultSuggestionPanel
            orgId={orgId}
            brand={order.brand}
            model={order.model}
            declaredFault={order.declaredFault}
            onPick={(s) =>
              onOrderSync?.({
                declaredFault: s.declaredFault,
                repairWork: s.repairWork || order.repairWork,
              })
            }
          />
          {stdTime && (
            <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
              <p className="font-bold">Tiempo estándar (referencia)</p>
              <p className="mt-0.5 text-xs text-sky-800">{formatStandardTimeHint(stdTime)}</p>
            </div>
          )}
          <div className="rt-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="rt-eyebrow capitalize">{profile.terms.diagnosis} técnico</p>
                <h3 className="rt-section-title capitalize">{profile.assetNoun} y trabajo a realizar</h3>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.cls}`}>{badge.label}</span>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="rt-label capitalize">{profile.terms.technician} responsable</span>
                <input
                  className="rt-input"
                  value={diag.technician}
                  onChange={(e) => setDiag((p) => ({ ...p, technician: e.target.value }))}
                  placeholder="Ej. Carlos"
                />
              </label>
            </div>

            <p className="rt-label mt-5">Componentes afectados</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {profileComponents(profile, order.deviceType).map((c) => {
                const on = diag.components.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleComponent(c.id)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm transition ${
                      on
                        ? 'border-brand-500 bg-brand-50 text-brand-700'
                        : 'border-ink-200 bg-white text-ink-600 hover:border-ink-300'
                    }`}
                  >
                    <span
                      className={`grid h-4 w-4 place-items-center rounded border text-[10px] ${
                        on ? 'border-brand-500 bg-brand-500 text-white' : 'border-ink-300'
                      }`}
                    >
                      {on ? '✓' : ''}
                    </span>
                    {c.label}
                  </button>
                );
              })}
            </div>

            <label className="mt-5 block">
              <span className="rt-label">Observaciones</span>
              <textarea
                className="rt-input min-h-[90px]"
                value={diag.observations}
                onChange={(e) => setDiag((p) => ({ ...p, observations: e.target.value }))}
                placeholder="Detalle del diagnóstico, pruebas realizadas, riesgos…"
              />
            </label>
          </div>
        </>
      )}

      {workshopMode && (
        <>
          <div className="flex justify-end">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.cls}`}>{badge.label}</span>
          </div>
          <div className="rt-card p-5">
            <label className="block">
              <span className="rt-label">Observaciones técnicas</span>
              <textarea
                className="rt-input min-h-[80px]"
                value={diag.observations}
                onChange={(e) => setDiag((p) => ({ ...p, observations: e.target.value }))}
                placeholder="Riesgos de seguridad, desgaste extra, recomendaciones al cliente…"
                disabled={locked}
              />
            </label>
          </div>
        </>
      )}

      {dualMode && (
        <>
          <div className="flex justify-end">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.cls}`}>{badge.label}</span>
          </div>
          <div className="rt-card p-5">
            <label className="block">
              <span className="rt-label">Observaciones técnicas</span>
              <textarea
                className="rt-input min-h-[80px]"
                value={diag.observations}
                onChange={(e) => setDiag((p) => ({ ...p, observations: e.target.value }))}
                placeholder="Códigos OBD, mediciones, recomendaciones al cliente…"
                disabled={locked}
              />
            </label>
          </div>
        </>
      )}

      {guidedMode && (
        <>
          <div className="flex justify-end">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.cls}`}>{badge.label}</span>
          </div>
          <div className="rt-card p-5">
            <label className="block">
              <span className="rt-label">Observaciones técnicas</span>
              <textarea
                className="rt-input min-h-[80px]"
                value={diag.observations}
                onChange={(e) => setDiag((p) => ({ ...p, observations: e.target.value }))}
                placeholder="Notas adicionales, riesgos, pruebas extra…"
                disabled={locked}
              />
            </label>
          </div>
        </>
      )}

      {guidedMode && profile.id === 'electrodomesticos' && (
        <ElectroServiceRecommendation diag={diag} setDiag={setDiag} locked={locked} />
      )}

      {profile.id === 'electrodomesticos' && repairOrder && (
        <ElectroVisitPanel
          order={repairOrder}
          disabled={locked}
          onUpdated={setRepairOrder}
        />
      )}

      {isBiciVariant && repairOrder && (
        <BiciTestRidePanel order={repairOrder} disabled={locked} onUpdated={setRepairOrder} />
      )}

      {(isCarroVariant || isMotoVariant) && repairOrder && (
        <CarRoadTestPanel order={repairOrder} disabled={locked} onUpdated={setRepairOrder} />
      )}

      {/* DVI — evidencia que el cliente ve en el portal */}
      <div className="rt-card p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="rt-eyebrow text-brand-600">Inspección digital (DVI)</p>
            <h3 className="rt-section-title">Evidencia para el cliente</h3>
          </div>
          <span className="text-[11px] font-semibold text-ink-400">
            {diag.media.length}/{MAX_MEDIA} fotos
          </span>
        </div>
        <p className="mt-1 text-sm text-ink-500">
          Fotos del daño que verá el cliente junto al diagnóstico. Genera confianza y respalda el
          presupuesto.
        </p>

        <input
          ref={mediaInputRef}
          type="file"
          accept="image/*"
          multiple
          capture="environment"
          className="hidden"
          onChange={(e) => {
            void addMedia(e.target.files);
            e.target.value = '';
          }}
        />

        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {diag.media.map((src, i) => (
            <div key={i} className="group relative overflow-hidden rounded-xl border border-ink-200">
              <img src={src} alt={`Evidencia ${i + 1}`} className="aspect-square w-full object-cover" />
              {!locked && (
                <button
                  type="button"
                  onClick={() => removeMedia(i)}
                  className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/70 text-xs text-white"
                  aria-label="Quitar"
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          {!locked && diag.media.length < MAX_MEDIA && (
            <button
              type="button"
              onClick={() => mediaInputRef.current?.click()}
              className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-brand-300 bg-brand-50/40 text-center text-brand-600 transition hover:bg-brand-50"
            >
              <span className="text-xl">📷</span>
              <span className="text-[11px] font-bold">Agregar</span>
            </button>
          )}
        </div>

        <label className="mt-4 block">
          <span className="rt-label">Video (enlace opcional)</span>
          <input
            className="rt-input"
            value={diag.videoUrl ?? ''}
            onChange={(e) => setDiag((p) => ({ ...p, videoUrl: e.target.value || null }))}
            placeholder="Pega un enlace (Drive, YouTube, WhatsApp…)"
            disabled={locked}
            inputMode="url"
          />
          <span className="mt-1 block text-[11px] text-ink-400">
            Para videos: súbelo a Drive/YouTube y pega el enlace. El cliente lo abrirá desde su portal.
          </span>
        </label>
      </div>

      <div className="rt-card p-5">
        <BudgetEditor
          title={profile.terms.budget}
          items={diag.budgetItems}
          totals={totals}
          fin={fin}
          locked={locked}
          onAdd={addItem}
          onPatch={patchItem}
          onRemove={removeItem}
          onOrderPart={(it) => void pushToPartsQueue(it)}
        />
      </div>

      {diag.shareToken && (
        <section className="rt-card diag-share diag-share--portal">
          <div className="diag-share__head diag-share__head--portal">
            <span className="diag-share__head-bar" aria-hidden="true" />
            <div>
              <p className="rt-eyebrow">Portal del cliente</p>
              <h3 className="rt-section-title">
                Link de seguimiento <strong>{shortShareId(diag.shareToken)}</strong>
              </h3>
            </div>
          </div>
          <div className="diag-share__body">
            <div className="diag-share__link-wrap">
              <div className="diag-share__link-field">
                <span className="diag-share__link-ico" aria-hidden="true">
                  🔗
                </span>
                <span className="diag-share__link-url" title={portalUrl(diag.shareToken)}>
                  {portalUrl(diag.shareToken)}
                </span>
              </div>
              <div className="diag-share__link-actions">
                <button
                  type="button"
                  className="diag-share__btn diag-share__btn--primary"
                  onClick={copyLink}
                >
                  Copiar
                </button>
                <button
                  type="button"
                  className="diag-share__btn diag-share__btn--ghost"
                  onClick={handleRotateLink}
                  disabled={busy}
                  title="Invalida el enlace anterior y genera uno nuevo"
                >
                  Regenerar
                </button>
                <a
                  href={portalUrl(diag.shareToken)}
                  target="_blank"
                  rel="noreferrer"
                  className="diag-share__btn diag-share__btn--doc"
                >
                  Abrir
                </a>
              </div>
            </div>
            {diag.approvalStatus === 'enviado' && (
              <div className="diag-share__approval">
                <span>Esperando respuesta del cliente.</span>
                <button
                  type="button"
                  className="diag-share__btn diag-share__btn--ghost !min-h-[32px] !px-3 !text-xs"
                  onClick={() => simulateDecision('aprobado')}
                  disabled={busy}
                >
                  Simular aprobación
                </button>
                <button
                  type="button"
                  className="diag-share__btn diag-share__btn--ghost !min-h-[32px] !px-3 !text-xs"
                  onClick={() => simulateDecision('rechazado')}
                  disabled={busy}
                >
                  Simular rechazo
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="rt-card diag-share diag-share--delivery">
        <div className="diag-share__head diag-share__head--delivery">
          <span className="diag-share__head-bar" aria-hidden="true" />
          <div>
            <p className="rt-eyebrow">Entrega y garantía</p>
            <h3 className="rt-section-title">Recibo de entrega con QR</h3>
          </div>
        </div>
        <div className="diag-share__body">
          <p className="diag-share__desc">
            El cliente escanea el QR y confirma la recepción <strong>a satisfacción</strong>: se cierra
            el servicio y puedes enviarle las condiciones de garantía.
          </p>
          <div className="diag-share__actions diag-share__actions--docs">
            <button
              type="button"
              className="diag-share__btn diag-share__btn--primary"
              onClick={() => generateReceipt('pdf')}
              disabled={delivBusy}
            >
              <span aria-hidden="true">📄</span> Recibo PDF
            </button>
            <button
              type="button"
              className="diag-share__btn diag-share__btn--doc"
              onClick={() => generateReceipt('png')}
              disabled={delivBusy}
            >
              <span aria-hidden="true">🖼</span> Recibo PNG
            </button>
          </div>
          <div className="diag-share__actions diag-share__actions--wa">
            <button
              type="button"
              className="diag-share__btn diag-share__btn--wa"
              onClick={sendReadyWhatsApp}
              disabled={delivBusy}
            >
              <span aria-hidden="true">📱</span> Avisar “listo” (WhatsApp)
            </button>
            <button
              type="button"
              className="diag-share__btn diag-share__btn--wa-soft"
              onClick={sendWarrantyWhatsApp}
              disabled={delivBusy}
            >
              <span aria-hidden="true">✓</span> Enviar garantía (WhatsApp)
            </button>
          </div>
          {delivToken && (
            <div className="diag-share__deliv-link">
              <div className="diag-share__link-wrap">
                <div className="diag-share__link-field">
                  <span className="diag-share__link-ico" aria-hidden="true">
                    🔗
                  </span>
                  <span className="diag-share__link-url" title={portalUrl(delivToken)}>
                    {portalUrl(delivToken)}
                  </span>
                </div>
                <div className="diag-share__link-actions">
                  <a
                    href={portalUrl(delivToken)}
                    target="_blank"
                    rel="noreferrer"
                    className="diag-share__btn diag-share__btn--primary"
                  >
                    Abrir portal
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="diag-share__footer">
        <button
          type="button"
          className="diag-share__btn diag-share__btn--doc"
          onClick={handleSave}
          disabled={busy || locked}
        >
          <span aria-hidden="true">💾</span> Guardar diagnóstico
        </button>
        <button
          type="button"
          className="diag-share__btn diag-share__btn--wa"
          onClick={handleSend}
          disabled={busy}
        >
          <span aria-hidden="true">📱</span>
          {diag.shareToken ? 'Reenviar al cliente (WhatsApp)' : 'Enviar al cliente (WhatsApp)'}
        </button>
        {!order.dbOrderId && (
          <p className="diag-share__footer-hint">
            Guarda la orden en la pestaña <strong>Datos</strong> para habilitar el envío al cliente.
          </p>
        )}
      </div>
    </div>
  );
}
