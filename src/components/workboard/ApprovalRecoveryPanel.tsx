import { useMemo, useState } from 'react';
import type { Customer, RepairOrder } from '../../types/database';
import {
  APPROVAL_REMINDER_MIN_HOURS,
  buildApprovalRecoveryQueue,
  buildApprovalRecoverySnapshot,
  formatHoursWaiting,
  type ApprovalRecoveryItem,
} from '../../lib/approvalRecovery';
import { formatMoney } from '../../lib/orderMoney';
import { repairOrderToServiceOrder } from '../../lib/orderMapper';
import { buildApprovalReminderMessage, openWhatsApp } from '../../services/whatsapp';

interface Props {
  orders: RepairOrder[];
  customers: Record<string, Customer>;
  onToast: (msg: string) => void;
}

function deviceTitle(order: RepairOrder, fallback: string): string {
  const b = order.device_brand ? order.device_brand.charAt(0).toUpperCase() + order.device_brand.slice(1) : '';
  return [b, order.device_model].filter(Boolean).join(' ') || fallback;
}

export function ApprovalRecoveryPanel({ orders, customers, onToast }: Props) {
  const snapshot = useMemo(() => buildApprovalRecoverySnapshot(orders), [orders]);
  const queue = useMemo(() => buildApprovalRecoveryQueue(orders, customers), [orders, customers]);
  const actionable = useMemo(() => queue.filter((q) => q.canWhatsApp), [queue]);

  const [modalOpen, setModalOpen] = useState(false);
  const [step, setStep] = useState<'confirm' | 'queue'>('confirm');
  const [queueIndex, setQueueIndex] = useState(0);
  const [openedIds, setOpenedIds] = useState<Set<string>>(() => new Set());

  if (snapshot.waitingCount === 0) return null;

  function closeModal() {
    setModalOpen(false);
    setStep('confirm');
    setQueueIndex(0);
  }

  function openWhatsAppForItem(item: ApprovalRecoveryItem) {
    if (!item.canWhatsApp || !item.customer?.phone) {
      onToast(item.skipReason ?? 'No se puede abrir WhatsApp');
      return;
    }
    const token = item.order.share_token ?? '';
    const svc = repairOrderToServiceOrder(item.order, item.customer);
    openWhatsApp(item.customer.phone, buildApprovalReminderMessage(svc, token));
    setOpenedIds((prev) => new Set(prev).add(item.order.id));
    onToast(`WhatsApp — ${item.customer.name}`);
  }

  function handleContinue() {
    if (actionable.length === 0) {
      onToast(`Ninguna orden supera ${APPROVAL_REMINDER_MIN_HOURS} h con teléfono y portal`);
      return;
    }
    setStep('queue');
    setQueueIndex(0);
  }

  function handleNext() {
    if (queueIndex < actionable.length - 1) {
      setQueueIndex((i) => i + 1);
    } else {
      onToast('Recorrido completado');
      closeModal();
    }
  }

  const current = actionable[queueIndex];

  return (
    <>
      <section className="prod-recovery rt-card">
        <div className="prod-recovery__main">
          <div className="prod-recovery__copy">
            <p className="prod-recovery__kicker">Recuperación de ingresos</p>
            <p className="prod-recovery__line">
              <strong>{snapshot.waitingCount}</strong> esperando aprobación
              <span className="prod-recovery__sep">·</span>
              <strong>{formatMoney(snapshot.waitingValue)}</strong> retenidos
            </p>
            <p className="prod-recovery__sub">
              {snapshot.eligibleCount > 0 ? (
                <>
                  <strong>{snapshot.eligibleCount}</strong> superan {APPROVAL_REMINDER_MIN_HOURS} h sin respuesta
                  {snapshot.highPriorityCount > 0 && (
                    <>
                      {' '}
                      · <span className="prod-recovery__urgent">{snapshot.highPriorityCount} prioritarias</span>
                    </>
                  )}
                </>
              ) : (
                <>Ninguna supera {APPROVAL_REMINDER_MIN_HOURS} h — espera antes de recordar</>
              )}
            </p>
          </div>
          <button
            type="button"
            className="prod-recovery__cta"
            disabled={snapshot.eligibleCount === 0}
            onClick={() => setModalOpen(true)}
          >
            Recuperar ingresos
          </button>
        </div>
      </section>

      {modalOpen && (
        <div className="prod-recovery-modal-backdrop" role="presentation" onClick={closeModal}>
          <div
            className="prod-recovery-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="prod-recovery-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            {step === 'confirm' ? (
              <>
                <h2 id="prod-recovery-modal-title" className="prod-recovery-modal__title">
                  Recuperar ingresos
                </h2>
                <p className="prod-recovery-modal__lead">
                  Se abrirán <strong>{actionable.length}</strong> conversaciones de WhatsApp,{' '}
                  <strong>una por una</strong>, con tu confirmación en cada paso.
                </p>
                <ul className="prod-recovery-modal__rules">
                  <li>Solo órdenes en aprobación con más de {APPROVAL_REMINDER_MIN_HOURS} h desde el envío</li>
                  <li>Con teléfono del cliente y enlace de portal</li>
                  <li>Tú envías cada mensaje desde WhatsApp — no hay envío automático</li>
                </ul>
                {queue.length > actionable.length && (
                  <p className="prod-recovery-modal__warn">
                    {queue.length - actionable.length} orden
                    {queue.length - actionable.length === 1 ? '' : 'es'} se omitirán (sin teléfono o portal).
                  </p>
                )}
                <p className="prod-recovery-modal__value">
                  Capital recuperable: <strong>{formatMoney(snapshot.eligibleValue)}</strong>
                </p>
                <div className="prod-recovery-modal__acts">
                  <button type="button" className="prod-recovery-modal__btn prod-recovery-modal__btn--ghost" onClick={closeModal}>
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="prod-recovery-modal__btn prod-recovery-modal__btn--pri"
                    disabled={actionable.length === 0}
                    onClick={handleContinue}
                  >
                    Continuar
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="prod-recovery-modal__queue-head">
                  <h2 id="prod-recovery-modal-title" className="prod-recovery-modal__title">
                    Cliente {queueIndex + 1} de {actionable.length}
                  </h2>
                  <button type="button" className="prod-recovery-modal__close" onClick={closeModal} aria-label="Cerrar">
                    ×
                  </button>
                </div>

                {current && (
                  <div className={`prod-recovery-modal__current${current.highPriority ? ' prod-recovery-modal__current--urgent' : ''}`}>
                    {current.highPriority && (
                      <span className="prod-recovery-modal__badge">Prioridad alta</span>
                    )}
                    <p className="prod-recovery-modal__client">{current.customer?.name ?? '—'}</p>
                    <p className="prod-recovery-modal__device">{deviceTitle(current.order, 'Equipo')}</p>
                    <p className="prod-recovery-modal__meta">
                      {formatMoney(current.value)} · enviado {formatHoursWaiting(current.hoursSinceSent)} atrás
                    </p>
                    <button
                      type="button"
                      className="prod-recovery-modal__btn prod-recovery-modal__btn--wa"
                      onClick={() => openWhatsAppForItem(current)}
                    >
                      Abrir WhatsApp
                    </button>
                  </div>
                )}

                <ul className="prod-recovery-modal__list" aria-label="Cola de recordatorios">
                  {actionable.map((item, idx) => {
                    const opened = openedIds.has(item.order.id);
                    const active = idx === queueIndex;
                    return (
                      <li key={item.order.id}>
                        <button
                          type="button"
                          className={`prod-recovery-modal__list-item${active ? ' prod-recovery-modal__list-item--active' : ''}${opened ? ' prod-recovery-modal__list-item--done' : ''}`}
                          onClick={() => setQueueIndex(idx)}
                        >
                          <span className="prod-recovery-modal__list-num">{idx + 1}</span>
                          <span className="prod-recovery-modal__list-body">
                            <span className="prod-recovery-modal__list-name">{item.customer?.name ?? '—'}</span>
                            <span className="prod-recovery-modal__list-sub">
                              {deviceTitle(item.order, 'Equipo')} · {formatHoursWaiting(item.hoursSinceSent)}
                            </span>
                          </span>
                          {opened && <span className="prod-recovery-modal__list-check">✓</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <div className="prod-recovery-modal__acts">
                  <button type="button" className="prod-recovery-modal__btn prod-recovery-modal__btn--ghost" onClick={closeModal}>
                    Cerrar
                  </button>
                  <button type="button" className="prod-recovery-modal__btn prod-recovery-modal__btn--pri" onClick={handleNext}>
                    {queueIndex < actionable.length - 1 ? 'Siguiente cliente' : 'Finalizar'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
