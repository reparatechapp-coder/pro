import type { PhotoType } from '../../types/database';
import type { ReceptionDraft } from '../../types/reception';
import { CHECK_SLOTS, CONDITION_SLOTS } from '../../types/reception';
import type { ServiceOrder } from '../../types/order';
import type { Organization } from '../../types/database';
import { formatReceptionDuration, receptionKpiLabel } from '../../lib/receptionTimer';
import { useActiveProfile } from '../../profiles';
import { isElectronicsCatalog, profileChecklist, profilePhotos } from '../../profiles/catalog';
import { deviceShowsImeiField } from '../../services/deviceTypes';
import { ReceptionActions } from './ReceptionActions';
import { OrderEventTimeline } from './OrderEventTimeline';
import { ReceptionTimerBar } from './ReceptionTimerBar';
import { BarcodeLabelButton } from '../labels/BarcodeLabelButton';

interface Props {
  order: ServiceOrder;
  draft: ReceptionDraft;
  completedAt?: string | null;
  organization: Organization | null;
  orgId: string;
  userId: string | null;
  receptionistName: string;
  onToast: (msg: string) => void;
}

export function ReceptionSummary({
  order,
  draft,
  completedAt,
  organization,
  orgId,
  userId,
  receptionistName,
  onToast,
}: Props) {
  const profile = useActiveProfile();
  const checklist = profileChecklist(profile, order.deviceType);
  const requiredPhotos = profilePhotos(profile, order.deviceType).required;
  const conditionRows = checklist.conditions
    .slice(0, CONDITION_SLOTS.length)
    .map((c, i) => ({ label: c.label, value: draft.checklist[CONDITION_SLOTS[i]] || '—' }));
  const checkRow = checklist.checks
    .slice(0, CHECK_SLOTS.length)
    .filter((_, i) => draft.checklist[CHECK_SLOTS[i]])
    .map((c) => c.label);

  return (
    <div className="space-y-4">
      <div className="rt-card border-2 border-accent-green/40 bg-accent-green/10 p-5">
        <h2 className="text-lg font-black text-accent-green">✓ Recepción documentada</h2>
        <p className="mt-1 text-sm text-gray-600 dark:text-slate-300">
          Orden #{order.orderNumber} · Genera el acta PDF o envía WhatsApp al cliente.
        </p>
        <div className="mt-3">
          <BarcodeLabelButton
            onToast={onToast}
            payload={{
              title: 'Orden de servicio',
              code: `RT-${order.orderNumber}`,
              subtitle: [
                order.brand ? order.brand.charAt(0).toUpperCase() + order.brand.slice(1) : '',
                order.model,
              ]
                .filter(Boolean)
                .join(' '),
              footer: order.clientName,
            }}
          />
        </div>
        {completedAt && (
          <p className="mt-2 text-xs text-gray-500">
            Finalizada: {new Date(completedAt).toLocaleString('es-CO')}
          </p>
        )}
        {order.receptionDurationSeconds != null && order.receptionDurationSeconds > 0 && (
          <p className="mt-2 text-sm font-bold text-accent-green">
            Tiempo recepción: {formatReceptionDuration(order.receptionDurationSeconds)} —{' '}
            {receptionKpiLabel(order.receptionDurationSeconds).label}
          </p>
        )}
        {order.feedbackRating && (
          <p className="mt-1 text-sm">Tu valoración: {'⭐'.repeat(order.feedbackRating)}</p>
        )}
      </div>

      {order.dbOrderId && order.receptionDurationSeconds != null && (
        <ReceptionTimerBar orderId={order.dbOrderId} savedDurationSeconds={order.receptionDurationSeconds} />
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rt-card p-4">
          <h3 className="rt-section-title mb-3 text-sm">Cliente y equipo</h3>
          <dl className="space-y-2 text-sm">
            <div>
              <dt className="text-gray-500">Cliente</dt>
              <dd className="font-semibold">{order.clientName}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Teléfono</dt>
              <dd>{order.phone}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Equipo</dt>
              <dd className="font-semibold">
                {[order.model, order.color, order.storage].filter(Boolean).join(' · ') || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">Falla declarada</dt>
              <dd>{order.declaredFault || '—'}</dd>
            </div>
            <div className="flex flex-wrap gap-6">
              {(!isElectronicsCatalog(profile) || deviceShowsImeiField(order.deviceType)) && order.imei ? (
                <div>
                  <dt className="text-gray-500">IMEI</dt>
                  <dd className="font-mono text-xs">{order.imei}</dd>
                </div>
              ) : null}
              {order.serial ? (
                <div>
                  <dt className="text-gray-500">Serie</dt>
                  <dd className="font-mono text-xs">{order.serial}</dd>
                </div>
              ) : null}
              <div>
                <dt className="text-gray-500">¿Enciende?</dt>
                <dd className={order.powersOn ? 'text-accent-green' : 'text-accent-red'}>
                  {order.powersOn ? 'Sí' : 'No'}
                </dd>
              </div>
            </div>
          </dl>
        </section>

        <section className="rt-card p-4">
          <h3 className="rt-section-title mb-3 text-sm">Checklist</h3>
          <ul className="text-sm space-y-1">
            {conditionRows.map((r) => (
              <li key={r.label}>
                {r.label}: <strong>{r.value}</strong>
              </li>
            ))}
            <li>
              Verificado: {checkRow.length > 0 ? checkRow.join(', ') : '—'}
            </li>
          </ul>
        </section>
      </div>

      <section className="rt-card p-4">
        <h3 className="rt-section-title mb-3 text-sm">Fotos registradas</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {requiredPhotos.map((p) => {
            const t = p.key as PhotoType;
            return (
              <div key={t}>
                <div className="mb-1 text-xs font-bold">{p.label}</div>
                {draft.photos[t]?.data_url ? (
                  <img
                    src={draft.photos[t]!.data_url}
                    alt={p.label}
                    className="aspect-[4/3] w-full rounded-lg object-cover"
                  />
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center rounded-lg bg-gray-100 text-xs text-gray-400 dark:bg-slate-800">
                    Sin foto
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {draft.signatureDataUrl && (
        <section className="rt-card p-4">
          <h3 className="rt-section-title mb-3 text-sm">Firma — {draft.signerName}</h3>
          <img
            src={draft.signatureDataUrl}
            alt="Firma"
            className="mx-auto max-h-32 rounded-lg border border-gray-200 bg-white dark:border-surface-border"
          />
        </section>
      )}

      <ReceptionActions
        order={order}
        draft={draft}
        organization={organization}
        orgId={orgId}
        userId={userId}
        receptionistName={receptionistName}
        completedAt={completedAt}
        onToast={onToast}
      />

      <OrderEventTimeline organizationId={orgId} orderId={order.dbOrderId} />
    </div>
  );
}
