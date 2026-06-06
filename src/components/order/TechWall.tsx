import { useCallback, useEffect, useState } from 'react';
import type { ServiceOrder } from '../../types/order';
import type { OrderNote, RepairOrder } from '../../types/database';
import { addOrderNote, listOrderNotes } from '../../services/orderNotes';
import {
  deviceIdentityFromServiceOrder,
  hasDeviceIdentity,
  identityLabel,
} from '../../lib/deviceIdentity';
import { assignTechnician, getRepairOrder, listDeviceHistory, listOrgRepairOrders } from '../../services/orders';
import { buildTechnicianRoster } from '../../lib/technicians';
import { OrderTasksPanel } from './OrderTasksPanel';
import { useActiveProfile, statusLabel } from '../../profiles';
import { daysSince } from '../../lib/workboard';
import { activeWarranty, warrantyForOrder } from '../../lib/warranty';
import { loadWorkshopSettings } from '../../services/workshopSettings';
import { DEFAULT_WORKSHOP } from '../../types/workshop';
import { useAuth } from '../../context/AuthContext';
import { KnowledgeBasePanel } from '../knowledge/KnowledgeBasePanel';

interface Props {
  order: ServiceOrder;
  orgId: string;
  technicianName: string;
  onToast: (msg: string) => void;
  onOpenHistoryOrder?: (ro: RepairOrder) => void;
}

function fmt(iso: string): string {
  return new Date(iso).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
}

export function TechWall({ order, orgId, technicianName, onToast, onOpenHistoryOrder }: Props) {
  const profile = useActiveProfile();
  const { organization } = useAuth();
  const [notes, setNotes] = useState<OrderNote[]>([]);
  const [history, setHistory] = useState<RepairOrder[]>([]);
  const [text, setText] = useState('');
  const [assigned, setAssigned] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [warrantyDays, setWarrantyDays] = useState(DEFAULT_WORKSHOP.defaultWarrantyDays);
  const [techRoster, setTechRoster] = useState<string[]>([]);

  const load = useCallback(async () => {
    if (!order.dbOrderId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [ns, ro, ws, orgOrders] = await Promise.all([
        listOrderNotes(orgId, order.dbOrderId),
        getRepairOrder(order.dbOrderId),
        loadWorkshopSettings(organization),
        listOrgRepairOrders(orgId),
      ]);
      setNotes(ns);
      setAssigned(ro?.assigned_technician ?? ro?.diagnosis_technician ?? '');
      setWarrantyDays(ws.defaultWarrantyDays || DEFAULT_WORKSHOP.defaultWarrantyDays);
      setTechRoster(buildTechnicianRoster(ws.technicians, orgOrders, technicianName));
      const idn = deviceIdentityFromServiceOrder(order, profile);
      const hist = hasDeviceIdentity(idn, profile)
        ? await listDeviceHistory(orgId, {
            imei: idn.imei,
            serial: idn.serial,
            plate: idn.plate,
            vin: idn.vin,
            excludeOrderId: order.dbOrderId,
          })
        : [];
      setHistory(hist);
    } finally {
      setLoading(false);
    }
  }, [order.dbOrderId, order.imei, order.serial, order.profileData, orgId, organization, profile]);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveNote() {
    if (!order.dbOrderId || !text.trim()) return;
    setBusy(true);
    try {
      const note = await addOrderNote({
        organizationId: orgId,
        orderId: order.dbOrderId,
        author: technicianName || 'Técnico',
        text,
      });
      setNotes((p) => [note, ...p]);
      setText('');
      onToast('Nota técnica agregada');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error al guardar nota');
    } finally {
      setBusy(false);
    }
  }

  async function saveAssigned() {
    if (!order.dbOrderId) return;
    setBusy(true);
    try {
      await assignTechnician(order.dbOrderId, assigned.trim(), {
        organizationId: orgId,
      });
      onToast(assigned.trim() ? `Asignado a ${assigned.trim()}` : 'Asignación quitada');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  if (!order.dbOrderId) {
    return (
      <div className="rt-card p-6 text-center text-sm text-ink-500">
        Guarda la orden en la pestaña <strong>Datos</strong> para usar el muro de trabajo.
      </div>
    );
  }

  const warn = activeWarranty(history, warrantyDays);

  return (
    <div className="space-y-4">
      {warn && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4">
          <p className="text-sm font-bold text-amber-800">⚠ Este equipo tiene garantía vigente</p>
          <p className="mt-1 text-sm text-amber-700">
            Orden <strong>#{warn.order.order_number}</strong> · entregada{' '}
            {warn.status.deliveredAt ? `hace ${daysSince(warn.status.deliveredAt)}d` : ''} ·{' '}
            <strong>{warn.status.daysLeft} día{warn.status.daysLeft === 1 ? '' : 's'}</strong> de garantía restante
            ({warrantyDays}d). Verifica si el ingreso corresponde a la misma falla antes de cobrar.
          </p>
        </div>
      )}

      {/* Asignación */}
      <div className="rt-card p-5">
        <p className="rt-eyebrow">Técnico asignado</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <input
            className="rt-input flex-1"
            value={assigned}
            onChange={(e) => setAssigned(e.target.value)}
            placeholder="Ej. Carlos"
            list="tech-wall-techs"
          />
          <button type="button" className="rt-btn-secondary" onClick={saveAssigned} disabled={busy}>
            Guardar
          </button>
        </div>
      </div>

      {/* Base de conocimiento (F19) */}
      <div className="rt-card p-5">
        <div className="flex items-center justify-between">
          <h3 className="rt-section-title">Base de conocimiento</h3>
          <span className="text-[11px] font-semibold text-ink-400">Solo equipo interno</span>
        </div>
        <p className="mt-1 text-xs text-ink-500">
          Procedimientos reutilizables por falla o modelo. «Usar en nota» copia el texto al muro.
        </p>
        <div className="mt-3">
          <KnowledgeBasePanel
            orgId={orgId}
            profileId={profile.id}
            author={technicianName || 'Técnico'}
            onToast={onToast}
            compact
            suggest={{
              brand: order.brand,
              model: order.model,
              failure: order.declaredFault,
            }}
            onInsertNote={(snippet) => {
              setText((prev) => (prev.trim() ? `${prev.trim()}\n\n${snippet}` : snippet));
            }}
          />
        </div>
      </div>

      {/* Notas técnicas */}
      <div className="rt-card p-5">
        <div className="flex items-center justify-between">
          <h3 className="rt-section-title">Notas técnicas (internas)</h3>
          <span className="text-[11px] font-semibold text-ink-400">No visibles para el cliente</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            className="rt-input flex-1"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && text.trim()) {
                e.preventDefault();
                void saveNote();
              }
            }}
            placeholder="Ej. Se detecta sulfatación en puerto / se solicitó flex nuevo"
          />
          <button type="button" className="rt-btn-primary" onClick={saveNote} disabled={busy || !text.trim()}>
            Agregar
          </button>
        </div>

        <ul className="mt-4 space-y-2">
          {loading && <li className="text-sm text-ink-400">Cargando…</li>}
          {!loading && notes.length === 0 && (
            <li className="rounded-xl border border-dashed border-ink-200 px-4 py-5 text-center text-sm text-ink-400">
              Sin notas todavía. Documenta cada paso de la reparación.
            </li>
          )}
          {notes.map((n) => (
            <li key={n.id} className="rounded-xl border border-ink-100 bg-ink-50/60 p-3">
              <div className="flex items-center justify-between text-[11px] font-semibold text-ink-400">
                <span>👤 {n.author}</span>
                <span>{fmt(n.created_at)}</span>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-sm text-ink-700">{n.text}</p>
            </li>
          ))}
        </ul>
      </div>

      {/* Tareas internas (#48) */}
      <div className="rt-card p-5">
        <h3 className="rt-section-title">Tareas internas</h3>
        <p className="mt-1 text-xs text-ink-500">Coordinación del equipo — no visible para el cliente.</p>
        <div className="mt-3">
          <OrderTasksPanel
            order={order}
            orgId={orgId}
            defaultAssignee={assigned || technicianName}
            onToast={onToast}
          />
        </div>
      </div>

      {/* Historial clínico del equipo */}
      <div className="rt-card p-5">
        <h3 className="rt-section-title">Historial clínico del {profile.assetNoun}</h3>
        <p className="mt-1 text-xs text-ink-500">
          {identityLabel(deviceIdentityFromServiceOrder(order, profile), profile)}
        </p>
        {!hasDeviceIdentity(deviceIdentityFromServiceOrder(order, profile), profile) && (
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Completa IMEI, serie o placa/VIN en Datos para vincular reparaciones anteriores.
          </p>
        )}
        {history.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-ink-200 px-4 py-5 text-center text-sm text-ink-400">
            Sin reparaciones previas registradas para este equipo.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-ink-100">
            {history.map((h) => {
              const w = warrantyForOrder(h, warrantyDays);
              return (
                <li key={h.id}>
                  <button
                    type="button"
                    onClick={() => onOpenHistoryOrder?.(h)}
                    className="flex w-full items-center justify-between py-2.5 text-left text-sm transition hover:bg-ink-50"
                  >
                    <div className="min-w-0">
                      <p className="font-mono font-bold text-ink-700">#{h.order_number}</p>
                      <p className="truncate text-xs text-ink-500">
                        {h.failure_reported || 'Sin falla registrada'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold text-ink-600">
                        {statusLabel(profile, h.status)}
                      </p>
                      {w?.active ? (
                        <p className="text-[11px] font-semibold text-emerald-600">
                          Garantía · {w.daysLeft}d
                        </p>
                      ) : (
                        <p className="text-[11px] text-ink-400">hace {daysSince(h.created_at)}d</p>
                      )}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <datalist id="tech-wall-techs">
        {techRoster.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
    </div>
  );
}
