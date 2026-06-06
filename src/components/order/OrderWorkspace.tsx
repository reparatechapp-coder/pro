import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { formatFirestoreError } from '../../lib/authErrors';
import { useBranch } from '../../context/BranchContext';
import {
  countRequiredPhotos,
  getReceptionSemaphore,
  isChecklistComplete,
  validateReceptionFinalize,
} from '../../lib/receptionValidation';
import {
  getRepairOrder,
  markReceptionStarted,
  saveOrderFeedback,
  saveReceptionTiming,
  setOrderStatus,
  upsertRepairOrder,
} from '../../services/orders';
import { finishReceptionTimer, startReceptionTimer } from '../../lib/receptionTimer';
import {
  createEmptyReceptionDraft,
  loadReceptionDraft,
  saveReceptionDraft,
} from '../../services/reception';
import { logOrderEvent } from '../../services/audit';
import { getCustomer, getCustomerByPhone, createCustomer, updateCustomer } from '../../services/customers';
import type { PhotoType, RepairOrder } from '../../types/database';
import type { ReceptionDraft } from '../../types/reception';
import type { OrderWorkspaceTab, ServiceOrder } from '../../types/order';
import { ReceptionChecklistForm } from '../reception/ReceptionChecklistForm';
import { PhotoCaptureGrid } from '../reception/PhotoCaptureGrid';
import { ReceptionVideoBlock } from '../reception/ReceptionVideoBlock';
import { SignatureCanvas } from '../reception/SignatureCanvas';
import { ReceptionSemaphore } from '../reception/ReceptionSemaphore';
import { ReceptionSummary } from '../reception/ReceptionSummary';
import { FeedbackModal } from '../reception/FeedbackModal';
import { DiagnosisPanel } from '../diagnosis/DiagnosisPanel';
import { OrderPosPanel } from '../finance/OrderPosPanel';
import { flowIdFromStatus, statusFromFlowId } from '../common/StatusStepper';
import { OrderProgressPanel } from './OrderProgressPanel';
import { OrderWorkspaceTop } from './OrderWorkspaceTop';
import { OrderWorkspaceTimerChip } from './OrderWorkspaceTimerChip';
import { useActiveProfile } from '../../profiles';
import { profilePhotos, receptionSpec } from '../../profiles/catalog';
import { ServiceOrderForm } from './ServiceOrderForm';
import { QuickReceptionForm } from './QuickReceptionForm';
import { TechWall } from './TechWall';
import { OrderCsatBanner } from './OrderCsatBanner';
import { OrderPartsPanel } from '../inventory/OrderPartsPanel';
import { repairOrderToServiceOrder } from '../../lib/orderMapper';
import { ClientChatPanel } from './ClientChatPanel';
import { SlaOrderPanel } from './SlaOrderPanel';
import { WarrantyCheckBanner } from './WarrantyCheckBanner';
import { buildWhatsAppMessage, openWhatsApp } from '../../services/whatsapp';
import { defaultWorkspaceTab } from '../../lib/orderWorkspaceTab';
interface Props {
  order: ServiceOrder;
  onChange: (patch: Partial<ServiceOrder>) => void;
  onOrderSync: (patch: Partial<ServiceOrder>) => void;
  onToast: (msg: string) => void;
  onNew: () => void;
}

function workspaceTabs(profileId: string): { id: OrderWorkspaceTab; label: string; title: string }[] {
  const partsShort =
    profileId === 'taller-vehiculos'
      ? 'Refacciones'
      : profileId === 'garantias'
        ? 'Pendientes'
        : 'Repuestos';
  const cobroShort = profileId === 'garantias' ? 'Resolución' : 'Cobro';
  return [
    { id: 'datos', label: 'Datos', title: 'Datos de la orden' },
    { id: 'recepcion', label: 'Recepción', title: 'Recepción blindada' },
    { id: 'resumen', label: 'Resumen', title: 'Resumen de recepción' },
    { id: 'diagnostico', label: profileId === 'electronicos' ? 'Diagnóstico' : 'Diagnóstico', title: profileId === 'electronicos' ? 'Centro de diagnóstico' : 'Diagnóstico y presupuesto' },
    { id: 'repuestos', label: partsShort, title: partsShort },
    { id: 'cobro', label: cobroShort, title: profileId === 'garantias' ? 'Resolución y cobro' : 'Cobro (POS)' },
    { id: 'muro', label: 'Muro', title: 'Muro técnico' },
    { id: 'chat', label: 'Chat', title: 'Chat con el cliente' },
  ];
}

export function OrderWorkspace({
  order,
  onChange,
  onOrderSync,
  onToast,
  onNew,
}: Props) {
  const { organization, profile, organizationId: orgId } = useAuth();
  const { activeBranchId } = useBranch();
  const activeProfile = useActiveProfile();

  const [tab, setTab] = useState<OrderWorkspaceTab>(() => defaultWorkspaceTab(order));
  const [entryMode, setEntryMode] = useState<'completa' | 'rapida'>('completa');
  const [draft, setDraft] = useState<ReceptionDraft>(createEmptyReceptionDraft());
  const [completedAt, setCompletedAt] = useState<string | null>(null);
  const [durationSeconds, setDurationSeconds] = useState<number | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [busy, setBusy] = useState(false);
  const [roLive, setRoLive] = useState<RepairOrder | null>(null);
  const [flowOpen, setFlowOpen] = useState(false);

  const spec = receptionSpec(activeProfile, order.deviceType);

  const validation = validateReceptionFinalize(
    draft,
    { customerName: order.clientName, failure: order.declaredFault },
    spec,
  );

  const photosCount = countRequiredPhotos(
    draft.photos,
    spec.requiredPhotos.map((p) => p.key),
  );

  const loadDraftForOrder = useCallback(async () => {
    if (!order.dbOrderId) return;
    const d = await loadReceptionDraft(order.dbOrderId, order.clientName);
    setDraft(d);
    const ro = await getRepairOrder(order.dbOrderId);
    setRoLive(ro ?? null);
    setCompletedAt(ro?.reception_completed_at ?? null);
    setDurationSeconds(ro?.reception_duration_seconds ?? order.receptionDurationSeconds ?? null);
    if (ro?.status) {
      const mapped = statusFromFlowId(ro.status);
      if (mapped !== order.status) onOrderSync({ status: mapped });
    }
    setTab(
      defaultWorkspaceTab(
        { ...order, receptionCompleted: Boolean(ro?.reception_completed_at) || order.receptionCompleted },
        ro,
      ),
    );
  }, [
    order,
    order.dbOrderId,
    order.clientName,
    order.receptionCompleted,
    order.receptionDurationSeconds,
    order.status,
    onOrderSync,
  ]);

  useEffect(() => {
    loadDraftForOrder();
  }, [loadDraftForOrder]);

  useEffect(() => {
    setTab(defaultWorkspaceTab(order));
  }, [order.dbOrderId, order.orderNumber]);

  useEffect(() => {
    if (!order.dbOrderId) {
      setRoLive(null);
      return;
    }
    void getRepairOrder(order.dbOrderId).then((ro) => setRoLive(ro ?? null));
  }, [order.dbOrderId, order.status]);

  async function ensureCustomerId(): Promise<string> {
    const name = order.clientName.trim() || 'Cliente sin nombre';
    if (!orgId || !order.phone.trim()) {
      throw new Error('Indica teléfono del cliente o selecciónalo en Clientes');
    }
    const phoneDigits = order.phone.replace(/\D/g, '');

    if (order.customerId) {
      const existing = await getCustomer(order.customerId);
      if (existing) {
        const samePhone = (existing.phone ?? '').replace(/\D/g, '') === phoneDigits;
        const sameName = existing.name.trim().toLowerCase() === name.toLowerCase();
        if (samePhone) {
          if (!sameName && name !== 'Cliente sin nombre') {
            await updateCustomer(existing.id, {
              name,
              phone: order.phone,
              document: order.document,
              email: order.email,
            });
            onToast(`Cliente actualizado: ${name}`);
          }
          return existing.id;
        }
        onOrderSync({ customerId: undefined });
      }
    }

    const byPhone = await getCustomerByPhone(orgId, order.phone);
    if (byPhone) {
      if (byPhone.name.trim().toLowerCase() === name.toLowerCase()) {
        onOrderSync({ customerId: byPhone.id });
        return byPhone.id;
      }
      throw new Error(
        `El teléfono ya pertenece a ${byPhone.name}. Usa otro número o abre ese cliente en Clientes.`,
      );
    }

    const customer = await createCustomer(orgId, {
      name,
      phone: order.phone,
      document: order.document,
      email: order.email,
      address: '',
      notes: '',
    });
    onToast('Cliente registrado en el directorio');
    onOrderSync({ customerId: customer.id });
    return customer.id;
  }

  async function syncOrderToDb(): Promise<string> {
    const customerId = await ensureCustomerId();
    const saved = await upsertRepairOrder(
      {
        organizationId: orgId,
        customerId,
        deviceId: order.deviceId ?? null,
        order,
        existingOrderId: order.dbOrderId,
        branchId: activeBranchId,
      },
      profile?.id ?? null,
    );
    onOrderSync({
      dbOrderId: saved.id,
      customerId: saved.customer_id,
      deviceId: saved.device_id ?? undefined,
    });
    return saved.id;
  }

  async function goToReception() {
    if (!order.clientName.trim() || !order.declaredFault.trim()) {
      onToast('Completa cliente y falla declarada antes de la recepción');
      setTab('datos');
      return;
    }
    setBusy(true);
    try {
      const orderId = order.dbOrderId ?? (await syncOrderToDb());
      startReceptionTimer(orderId);
      await markReceptionStarted(orderId);
      const d = await loadReceptionDraft(orderId, order.clientName);
      setDraft(d);
      const ro = await getRepairOrder(orderId);
      setRoLive(ro ?? null);
      setTab('recepcion');
    } catch (e) {
      onToast(formatFirestoreError(e));
    } finally {
      setBusy(false);
    }
  }

  async function quickReception(notify: boolean) {
    if (!order.clientName.trim() || !order.phone.trim() || !order.declaredFault.trim()) {
      onToast('Completa cliente, teléfono y falla declarada');
      return;
    }
    setBusy(true);
    try {
      const orderId = order.dbOrderId ?? (await syncOrderToDb());
      await setOrderStatus(orderId, 'recepcion_incompleta', {
        organizationId: orgId,
        userId: profile?.id ?? null,
        label: 'Recepción incompleta',
      });
      if (notify && order.phone.trim()) {
        openWhatsApp(order.phone, buildWhatsAppMessage(order, 'recibido'));
      }
      onOrderSync({ status: 'recepcion_incompleta' });
      onToast(`Orden #${order.orderNumber} guardada · Recepción incompleta`);
      onNew();
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error al guardar recepción rápida');
    } finally {
      setBusy(false);
    }
  }

  async function saveDraftPartial() {
    if (!order.dbOrderId || !orgId) {
      onToast('Primero continúa a recepción para crear la orden en base de datos');
      return;
    }
    setBusy(true);
    try {
      await saveReceptionDraft(orgId, order.dbOrderId, profile?.id ?? null, draft, false);
      onToast('Borrador de recepción guardado');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error al guardar');
    } finally {
      setBusy(false);
    }
  }

  async function finalizeReception() {
    const v = validateReceptionFinalize(
      draft,
      { customerName: order.clientName, failure: order.declaredFault },
      spec,
    );
    if (!v.ok) {
      onToast(`No se puede finalizar: ${v.missing.join(', ')}`);
      return;
    }
    setBusy(true);
    try {
      const orderId = order.dbOrderId ?? (await syncOrderToDb());
      await saveReceptionDraft(orgId, orderId, profile?.id ?? null, draft, true);
      const seconds = finishReceptionTimer(orderId);
      if (seconds != null) {
        await saveReceptionTiming(orderId, seconds);
        setDurationSeconds(seconds);
        onOrderSync({ receptionCompleted: true, receptionDurationSeconds: seconds });
      } else {
        onOrderSync({ receptionCompleted: true });
      }
      const ro = await getRepairOrder(orderId);
      setCompletedAt(ro?.reception_completed_at ?? new Date().toISOString());
      await setOrderStatus(orderId, 'recepcion', {
        organizationId: orgId,
        userId: profile?.id ?? null,
        label: 'Recepción completa — pendiente de diagnóstico',
      });
      onOrderSync({ status: 'recibido', receptionCompleted: true });
      setShowFeedback(true);
      onToast('Recepción finalizada · Orden en pendientes de diagnóstico');
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Error al finalizar';
      onToast(/quota|setitem on storage/i.test(msg) ? 'Memoria llena: quita el video o fotos opcionales e intenta de nuevo.' : msg);
    } finally {
      setBusy(false);
    }
  }

  function patchPhoto(type: PhotoType, dataUrl: string) {
    setDraft((prev) => ({
      ...prev,
      photos: {
        ...prev.photos,
        [type]: {
          id: type,
          organization_id: orgId,
          order_id: order.dbOrderId ?? '',
          photo_type: type,
          storage_path: '',
          data_url: dataUrl,
          created_at: new Date().toISOString(),
        },
      },
    }));
    if (order.dbOrderId) {
      void logOrderEvent({
        organizationId: orgId,
        orderId: order.dbOrderId,
        userId: profile?.id ?? null,
        eventType: 'PHOTO_ADDED',
        description: profilePhotos(activeProfile, order.deviceType)
          .required.concat(profilePhotos(activeProfile, order.deviceType).optional)
          .find((p) => p.key === type)?.label ?? type,
        metadata: { photo_type: type },
      });
    }
  }

  function removePhoto(type: PhotoType) {
    setDraft((prev) => {
      const next = { ...prev.photos };
      delete next[type];
      return { ...prev, photos: next };
    });
  }

  const sem = getReceptionSemaphore(
    draft,
    Boolean(order.clientName.trim()),
    Boolean(order.declaredFault.trim()),
    spec,
  );

  async function submitFeedback(rating: number, comment: string) {
    if (order.dbOrderId) {
      await saveOrderFeedback(order.dbOrderId, rating, comment);
      onOrderSync({ feedbackRating: rating });
    }
    setShowFeedback(false);
    setTab('resumen');
  }

  const tabs = workspaceTabs(activeProfile.id);
  const statusFlowId = flowIdFromStatus(order.status);
  const statusStep = activeProfile.statusFlow.find((s) => s.id === statusFlowId);

  function selectWorkspaceTab(id: string) {
    const step = id as OrderWorkspaceTab;
    if (step === 'recepcion') goToReception();
    else if (step === 'resumen' && !order.receptionCompleted && !completedAt) {
      onToast('Finaliza la recepción primero');
    } else setTab(step);
  }

  return (
    <div className="space-y-2">
      <OrderWorkspaceTop
        orderNumber={order.orderNumber}
        profileName={activeProfile.name}
        profileIcon={activeProfile.icon}
        tabs={tabs}
        activeTab={tab}
        onSelectTab={selectWorkspaceTab}
        timerSlot={
          (tab === 'recepcion' || tab === 'resumen') && order.dbOrderId ? (
            <OrderWorkspaceTimerChip orderId={order.dbOrderId} savedDurationSeconds={durationSeconds} />
          ) : undefined
        }
        statusLabel={order.dbOrderId ? (statusStep?.label ?? order.status) : null}
        flowOpen={flowOpen}
        onToggleFlow={order.dbOrderId ? () => setFlowOpen((o) => !o) : undefined}
      />

      {roLive && profile ? <SlaOrderPanel order={roLive} profileId={profile.id} /> : null}
      {order.dbOrderId ? <OrderCsatBanner order={order} orgId={orgId} onToast={onToast} /> : null}

      {flowOpen && order.dbOrderId ? (
        <OrderProgressPanel
          order={order}
          profile={activeProfile}
          orgId={orgId}
          userId={profile?.id ?? null}
          onToast={onToast}
          onStatusChange={onOrderSync}
        />
      ) : null}
      <FeedbackModal
        open={showFeedback}
        onSubmit={(r, c) => void submitFeedback(r, c)}
        onSkip={() => {
          setShowFeedback(false);
          setTab('resumen');
        }}
      />

      {tab === 'datos' && (
        <div className="space-y-3">
          {order.dbOrderId && orgId ? <WarrantyCheckBanner order={order} orgId={orgId} /> : null}
          {entryMode === 'rapida' && (
            <QuickReceptionForm
              order={order}
              onChange={onChange}
              onQuickSave={quickReception}
              busy={busy}
              entryMode={entryMode}
              onEntryModeChange={setEntryMode}
            />
          )}
        </div>
      )}

      {tab === 'datos' && entryMode === 'completa' && (
        <ServiceOrderForm
          order={order}
          entryMode={entryMode}
          onEntryModeChange={setEntryMode}
          onChange={onChange}
          onSave={async () => {
            try {
              await syncOrderToDb();
              onToast(`Orden #${order.orderNumber} guardada en base de datos`);
            } catch (e) {
              onToast(e instanceof Error ? e.message : 'Error');
            }
          }}
          onNew={onNew}
          busy={busy}
          onGoReception={goToReception}
          onTabMessage={onToast}
        />
      )}

      {tab === 'recepcion' && (
        <div className="space-y-4">
          <ReceptionSemaphore
            validation={{ ...validation, semaphore: sem }}
            checklistDone={isChecklistComplete(draft.checklist, spec.conditionCount)}
            photosCount={photosCount}
            photosTotal={spec.requiredPhotos.length}
            hasSignature={Boolean(draft.signatureDataUrl)}
          />

          <ReceptionChecklistForm
            value={draft.checklist}
            deviceType={order.deviceType}
            onChange={(checklist) => setDraft((p) => ({ ...p, checklist }))}
          />

          <PhotoCaptureGrid
            deviceType={order.deviceType}
            photos={draft.photos}
            onCapture={patchPhoto}
            onRemove={removePhoto}
          />

          <ReceptionVideoBlock
            videoUrl={draft.videoUrl}
            videoClipDataUrl={draft.videoClipDataUrl}
            onUrlChange={(videoUrl) => setDraft((p) => ({ ...p, videoUrl }))}
            onClipChange={(videoClipDataUrl) => setDraft((p) => ({ ...p, videoClipDataUrl }))}
            onToast={onToast}
          />

          <SignatureCanvas
            value={draft.signatureDataUrl}
            signerName={draft.signerName || order.clientName}
            onSignerNameChange={(signerName) => setDraft((p) => ({ ...p, signerName }))}
            onChange={(signatureDataUrl) => setDraft((p) => ({ ...p, signatureDataUrl }))}
          />

          <div className="flex flex-wrap gap-3">
            <button type="button" className="rt-btn-secondary" onClick={saveDraftPartial} disabled={busy}>
              Guardar borrador
            </button>
            <button
              type="button"
              className="rt-btn-primary flex-1 sm:flex-none"
              onClick={finalizeReception}
              disabled={busy || !validation.ok}
            >
              Finalizar recepción (evidencia completa)
            </button>
          </div>
          {!validation.ok && (
            <p className="text-center text-xs text-gray-500">
              Completa checklist, fotos obligatorias y firma para finalizar y generar el acta PDF.
            </p>
          )}
        </div>
      )}

      {tab === 'resumen' && (
        <ReceptionSummary
          order={order}
          draft={draft}
          completedAt={completedAt}
          organization={organization}
          orgId={orgId}
          userId={profile?.id ?? null}
          receptionistName={profile?.name ?? 'Recepción'}
          onToast={onToast}
        />
      )}

      {tab === 'diagnostico' && (
        <DiagnosisPanel
          order={order}
          orgId={orgId}
          userId={profile?.id ?? null}
          technicianName={profile?.name ?? ''}
          onToast={onToast}
          onOrderSync={onOrderSync}
        />
      )}

      {tab === 'repuestos' && (
        <OrderPartsPanel
          order={order}
          orgId={orgId}
          onToast={onToast}
          onStatusChange={onOrderSync}
        />
      )}

      {tab === 'cobro' && (
        <OrderPosPanel
          order={order}
          orgId={orgId}
          userId={profile?.id ?? null}
          onToast={onToast}
          onDepositChange={(deposit, paymentMethod) =>
            onOrderSync({ deposit, paymentMethod })
          }
        />
      )}

      {tab === 'muro' && (
        <TechWall
          order={order}
          orgId={orgId}
          technicianName={profile?.name ?? 'Técnico'}
          onToast={onToast}
          onOpenHistoryOrder={async (ro) => {
            const client = ro.customer_id ? await getCustomer(ro.customer_id) : null;
            onOrderSync(
              repairOrderToServiceOrder(
                ro,
                client
                  ? {
                      name: client.name,
                      phone: client.phone,
                      document: client.document,
                      email: client.email,
                    }
                  : undefined,
              ),
            );
            setTab('datos');
            onToast(`Orden #${ro.order_number} cargada`);
          }}
        />
      )}

      {tab === 'chat' && <ClientChatPanel order={order} orgId={orgId} onToast={onToast} />}
    </div>
  );
}
