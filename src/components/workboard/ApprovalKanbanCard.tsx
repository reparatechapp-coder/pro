import type { MouseEvent } from 'react';
import type { Customer, RepairOrder } from '../../types/database';
import { daysSinceSent, formatSentAgo } from '../../lib/productionBoard';
import { formatMoney } from '../../lib/orderMoney';
import { computeSlaState } from '../../lib/sla';
import { SlaTimerBadge } from './SlaTimerBadge';
import { buildApprovalMessage, openWhatsApp, portalUrl } from '../../services/whatsapp';
import { repairOrderToServiceOrder } from '../../lib/orderMapper';
import { openSingleApprovalReminder } from '../../lib/approvalRecoveryActions';

interface Props {
  order: RepairOrder;
  client: Customer | undefined;
  profileId: string;
  deviceTitle: string;
  busy: boolean;
  onOpen: () => void;
  onToast: (msg: string) => void;
}

export function ApprovalKanbanCard({
  order,
  client,
  profileId,
  deviceTitle,
  busy,
  onOpen,
  onToast,
}: Props) {
  const budget = order.diagnosis_total ?? order.estimated_cost ?? 0;
  const sentDays = daysSinceSent(order);
  const sla = computeSlaState(order, profileId);
  const token = order.share_token ?? '';

  function stop(e: MouseEvent) {
    e.stopPropagation();
  }

  function requirePhone(): string | null {
    const phone = client?.phone?.trim();
    if (!phone) {
      onToast('Sin teléfono del cliente');
      return null;
    }
    return phone;
  }

  function handleWhatsApp(e: MouseEvent) {
    stop(e);
    openSingleApprovalReminder(order, client, onToast);
  }

  function handleResendPortal(e: MouseEvent) {
    stop(e);
    if (!token) {
      onToast('Sin enlace de portal — abre la orden y envía el diagnóstico');
      return;
    }
    const url = portalUrl(token);
    void navigator.clipboard?.writeText(url).catch(() => undefined);
    const phone = client?.phone?.trim();
    if (phone && client) {
      const svc = repairOrderToServiceOrder(order, client);
      openWhatsApp(phone, buildApprovalMessage(svc, token));
      onToast('Portal reenviado por WhatsApp');
    } else {
      onToast('Enlace copiado al portapapeles');
    }
  }

  function handleCall(e: MouseEvent) {
    stop(e);
    const phone = requirePhone();
    if (!phone) return;
    window.location.href = `tel:${phone.replace(/\s/g, '')}`;
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
      className={`prod-approval-card${busy ? ' prod-approval-card--busy' : ''}`}
    >
      <div className="prod-approval-card__head">
        <span className="prod-approval-card__device">{deviceTitle}</span>
        {sla && <SlaTimerBadge sla={sla} />}
      </div>
      <p className="prod-approval-card__client">{client?.name ?? '—'}</p>
      <dl className="prod-approval-card__meta">
        <div>
          <dt>Presupuesto</dt>
          <dd>{formatMoney(budget)}</dd>
        </div>
        <div>
          <dt>Enviado</dt>
          <dd>{order.diagnosis_sent_at ? formatSentAgo(sentDays) : '—'}</dd>
        </div>
      </dl>
      <div className="prod-approval-card__acts" onClick={stop} onKeyDown={(e) => e.stopPropagation()}>
        <button type="button" className="prod-approval-card__btn" disabled={busy} onClick={handleWhatsApp}>
          WhatsApp
        </button>
        <button type="button" className="prod-approval-card__btn" disabled={busy} onClick={handleResendPortal}>
          Reenviar portal
        </button>
        <button type="button" className="prod-approval-card__btn" disabled={busy} onClick={handleCall}>
          Llamar
        </button>
      </div>
    </div>
  );
}
