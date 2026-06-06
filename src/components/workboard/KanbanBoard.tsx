import { useState } from 'react';
import type { BusinessProfile } from '../../profiles';
import type { Customer, RepairOrder } from '../../types/database';
import { daysSince, orderValue, priorityOf, PRIORITY_META } from '../../lib/workboard';
import { computeSlaState } from '../../lib/sla';
import { SlaTimerBadge } from './SlaTimerBadge';
import { TechnicianAssignSelect } from './TechnicianAssignSelect';
import { ApprovalKanbanCard } from './ApprovalKanbanCard';
import { formatMoney } from '../../lib/orderMoney';

interface Props {
  orders: RepairOrder[];
  customers: Record<string, Customer>;
  profile: BusinessProfile;
  roster: string[];
  busyId: string | null;
  assigningId?: string | null;
  productionMode?: boolean;
  onMove: (orderId: string, flowId: string, label: string) => void;
  onOpen: (order: RepairOrder) => void;
  onAssign: (orderId: string, technician: string) => void;
  onToast?: (msg: string) => void;
}

/** Máximo de tarjetas "Entregado" para no saturar la columna de cerradas. */
const DELIVERED_LIMIT = 12;

export function KanbanBoard({
  orders,
  customers,
  profile,
  roster,
  busyId,
  assigningId,
  productionMode = false,
  onMove,
  onOpen,
  onAssign,
  onToast,
}: Props) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<string | null>(null);

  function deviceLabel(o: RepairOrder): string {
    const b = o.device_brand ? o.device_brand.charAt(0).toUpperCase() + o.device_brand.slice(1) : '';
    return [b, o.device_model].filter(Boolean).join(' ') || profile.assetNoun;
  }

  const columns = productionMode
    ? profile.statusFlow.filter((col) => col.id !== 'recepcion_incompleta')
    : profile.statusFlow;

  const byStatus = (statusId: string): RepairOrder[] => {
    const list = orders.filter((o) => o.status === statusId);
    if (statusId === 'entregado') {
      return [...list]
        .sort((a, b) => (b.closed_at ?? b.updated_at).localeCompare(a.closed_at ?? a.updated_at))
        .slice(0, DELIVERED_LIMIT);
    }
    return list.sort((a, b) => daysSince(b.updated_at) - daysSince(a.updated_at));
  };

  return (
    <div className="flex gap-3 overflow-x-auto pb-3">
      {columns.map((col) => {
        const cards = byStatus(col.id);
        const colValue = cards.reduce((s, o) => s + orderValue(o), 0);
        const isOver = overCol === col.id;
        const isApprovalCol = col.id === 'esperando_aprobacion';
        return (
          <div
            key={col.id}
            onDragOver={(e) => {
              e.preventDefault();
              setOverCol(col.id);
            }}
            onDragLeave={() => setOverCol((c) => (c === col.id ? null : c))}
            onDrop={(e) => {
              e.preventDefault();
              setOverCol(null);
              const id = e.dataTransfer.getData('text/plain') || dragId;
              if (id) onMove(id, col.id, col.label);
              setDragId(null);
            }}
            className={`flex shrink-0 flex-col rounded-2xl border p-2 transition ${
              isApprovalCol && productionMode ? 'w-72' : 'w-64'
            } ${isOver ? 'border-brand-400 bg-brand-50/60' : 'border-ink-200 bg-ink-50/60'} ${
              isApprovalCol && productionMode ? 'prod-kanban-col--approval' : ''
            }`}
          >
            <div className="flex items-center justify-between px-2 py-1.5">
              <span className="text-xs font-bold uppercase tracking-wide text-ink-600">{col.label}</span>
              <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-ink-500">
                {cards.length}
              </span>
            </div>
            {colValue > 0 && (
              <p className="px-2 pb-1 text-[10px] font-semibold text-ink-400">{formatMoney(colValue)}</p>
            )}

            <div className="flex min-h-[60px] flex-1 flex-col gap-2 px-0.5 pb-1">
              {cards.map((o) => {
                const client = customers[o.customer_id];
                const saving = busyId === o.id;

                if (productionMode && isApprovalCol) {
                  return (
                    <div
                      key={o.id}
                      draggable={!saving}
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', o.id);
                        e.dataTransfer.effectAllowed = 'move';
                        setDragId(o.id);
                      }}
                      onDragEnd={() => setDragId(null)}
                      className={saving ? 'animate-pulse' : ''}
                    >
                      <ApprovalKanbanCard
                        order={o}
                        client={client}
                        profileId={profile.id}
                        deviceTitle={deviceLabel(o)}
                        busy={saving}
                        onOpen={() => onOpen(o)}
                        onToast={onToast ?? (() => undefined)}
                      />
                    </div>
                  );
                }

                const days = daysSince(o.updated_at);
                const pr = PRIORITY_META[priorityOf(days)];
                const dragging = dragId === o.id;
                const sla = computeSlaState(o, profile.id);
                return (
                  <div
                    key={o.id}
                    draggable={!saving}
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', o.id);
                      e.dataTransfer.effectAllowed = 'move';
                      setDragId(o.id);
                    }}
                    onDragEnd={() => setDragId(null)}
                    onClick={() => onOpen(o)}
                    className={`cursor-pointer rounded-xl border border-ink-200 border-l-4 bg-white p-2.5 text-left shadow-sm transition hover:shadow-md ${pr.row} ${
                      dragging ? 'opacity-40' : ''
                    } ${saving ? 'animate-pulse' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-xs font-bold text-ink-700">#{o.order_number}</span>
                      <span className="flex flex-wrap items-center justify-end gap-1">
                        {sla && <SlaTimerBadge sla={sla} />}
                        <span className="flex items-center gap-1 text-[10px] font-semibold text-ink-500">
                          <span className={`h-1.5 w-1.5 rounded-full ${pr.dot}`} />
                          {days}d
                        </span>
                      </span>
                    </div>
                    <p className="mt-1 truncate text-sm font-semibold text-ink-800">{deviceLabel(o)}</p>
                    <p className="truncate text-xs text-ink-500">{client?.name ?? '—'}</p>
                    <div className="mt-2">
                      <TechnicianAssignSelect
                        order={o}
                        roster={roster}
                        compact
                        disabled={assigningId === o.id || busyId === o.id}
                        onAssign={onAssign}
                      />
                    </div>
                  </div>
                );
              })}
              {cards.length === 0 && (
                <p className="px-2 py-3 text-center text-[11px] text-ink-300">Arrastra aquí</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
