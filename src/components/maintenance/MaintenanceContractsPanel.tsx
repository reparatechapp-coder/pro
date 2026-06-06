import { useEffect, useMemo, useState } from 'react';
import {
  buildMaintenanceReminderMessage,
  deleteMaintenanceContract,
  listDueMaintenanceContracts,
  listMaintenanceContracts,
  maintenanceReminderWaUrl,
  recordMaintenanceVisit,
  setMaintenanceContractStatus,
  upsertMaintenanceContract,
  type MaintenanceContractRow,
} from '../../services/maintenanceContracts';
import { getCustomerWithHistory, listCustomers } from '../../services/customers';
import { addMaintenanceInterval } from '../../lib/maintenanceSchedule';
import { formatMoney } from '../../lib/orderMoney';
import {
  INTERVAL_LABELS,
  type MaintenanceContractInput,
  type MaintenanceContractStatus,
  type MaintenanceInterval,
} from '../../types/maintenance';
import type { Customer, Device } from '../../types/database';
import { AdminSection } from '../layout/AdminSection';

interface Props {
  orgId: string;
  workshopName: string;
  onToast: (msg: string) => void;
}

const empty: MaintenanceContractInput = {
  customer_id: '',
  device_id: null,
  title: '',
  interval: 'quarterly',
  custom_interval_days: 30,
  amount_per_visit: 0,
  start_date: new Date().toISOString().slice(0, 10),
  next_due_date: new Date().toISOString().slice(0, 10),
  end_date: null,
  status: 'active',
  visits_included: null,
  notes: '',
};

type FilterMode = 'all' | 'due' | 'overdue';

export function MaintenanceContractsPanel({ orgId, workshopName, onToast }: Props) {
  const [rows, setRows] = useState<MaintenanceContractRow[]>([]);
  const [dueCount, setDueCount] = useState(0);
  const [filter, setFilter] = useState<FilterMode>('all');
  const [form, setForm] = useState<MaintenanceContractInput>(empty);
  const [editId, setEditId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [visitsLimited, setVisitsLimited] = useState(false);

  const load = () => {
    void listMaintenanceContracts(orgId).then(setRows);
    void listDueMaintenanceContracts(orgId, 14).then((d) => setDueCount(d.length));
    void listCustomers(orgId).then(setCustomers);
  };

  useEffect(() => {
    load();
  }, [orgId]);

  useEffect(() => {
    if (!form.customer_id) {
      setDevices([]);
      return;
    }
    void getCustomerWithHistory(form.customer_id).then((h) => setDevices(h?.devices ?? []));
  }, [form.customer_id]);

  const filtered = useMemo(() => {
    if (filter === 'due') return rows.filter((r) => r.dueSoon && r.effectiveStatus === 'active');
    if (filter === 'overdue') return rows.filter((r) => r.overdue);
    return rows;
  }, [rows, filter]);

  function resetForm() {
    setForm(empty);
    setEditId(null);
    setVisitsLimited(false);
  }

  function startEdit(r: MaintenanceContractRow) {
    setEditId(r.id);
    setForm({
      customer_id: r.customer_id,
      device_id: r.device_id,
      title: r.title,
      interval: r.interval,
      custom_interval_days: r.custom_interval_days,
      amount_per_visit: r.amount_per_visit,
      start_date: r.start_date.slice(0, 10),
      next_due_date: r.next_due_date.slice(0, 10),
      end_date: r.end_date?.slice(0, 10) ?? null,
      status: r.status,
      visits_included: r.visits_included,
      notes: r.notes,
    });
    setVisitsLimited(r.visits_included != null);
  }

  async function save() {
    if (!form.customer_id || !form.title.trim()) {
      onToast('Cliente y nombre del plan son obligatorios');
      return;
    }
    setBusy(true);
    try {
      const payload: MaintenanceContractInput = {
        ...form,
        visits_included: visitsLimited ? Math.max(1, form.visits_included ?? 1) : null,
        next_due_date:
          form.next_due_date ||
          addMaintenanceInterval(form.start_date, form.interval, form.custom_interval_days),
      };
      await upsertMaintenanceContract(orgId, payload, editId ?? undefined);
      resetForm();
      load();
      onToast(editId ? 'Contrato actualizado' : 'Contrato de mantenimiento creado');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error al guardar');
    } finally {
      setBusy(false);
    }
  }

  async function visitDone(id: string) {
    setBusy(true);
    try {
      await recordMaintenanceVisit(id);
      load();
      onToast('Visita registrada — próxima fecha actualizada');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  async function setStatus(id: string, status: MaintenanceContractStatus) {
    try {
      await setMaintenanceContractStatus(id, status);
      load();
      onToast(status === 'paused' ? 'Contrato pausado' : status === 'active' ? 'Contrato activo' : 'Estado actualizado');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    }
  }

  function remindWa(r: MaintenanceContractRow) {
    const customer = customers.find((c) => c.id === r.customer_id);
    if (!customer?.phone?.trim()) {
      onToast('El cliente no tiene teléfono');
      return;
    }
    const msg = buildMaintenanceReminderMessage(r, customer, workshopName);
    window.open(maintenanceReminderWaUrl(customer.phone, msg), '_blank', 'noopener,noreferrer');
  }

  const customerName = (id: string) => customers.find((c) => c.id === id)?.name ?? '—';

  return (
    <AdminSection
      title="Contratos de mantenimiento"
      hint="F38 — visitas recurrentes y recordatorio WhatsApp"
      barTone="amber"
      meta={dueCount > 0 ? `${dueCount} por vencer` : undefined}
    >
      {dueCount > 0 && (
        <p className="adm-badge adm-badge--warn" style={{ display: 'block', padding: '6px 10px', borderRadius: 8 }}>
          {dueCount} contrato{dueCount === 1 ? '' : 's'} con visita en los próximos 14 días
        </p>
      )}

      <div className="adm-filters" role="group" aria-label="Filtrar contratos">
        {(
          [
            { id: 'all' as const, label: 'Todos' },
            { id: 'due' as const, label: 'Por vencer' },
            { id: 'overdue' as const, label: 'Vencidos' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            className={`adm-filter-btn${filter === t.id ? ' adm-filter-btn--on' : ''}`}
            onClick={() => setFilter(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="adm-form adm-form--2">
        <label className="block sm:col-span-2">
          <span className="rt-label">Cliente *</span>
          <select
            className="rt-input"
            value={form.customer_id}
            onChange={(e) => setForm({ ...form, customer_id: e.target.value, device_id: null })}
          >
            <option value="">— Seleccionar —</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.phone ? `· ${c.phone}` : ''}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="rt-label">Equipo (opcional)</span>
          <select
            className="rt-input"
            value={form.device_id ?? ''}
            onChange={(e) => setForm({ ...form, device_id: e.target.value || null })}
            disabled={!form.customer_id}
          >
            <option value="">— Cualquier equipo del cliente —</option>
            {devices.map((d) => (
              <option key={d.id} value={d.id}>
                {d.brand} {d.model} {d.imei ? `· ${d.imei}` : ''}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="rt-label">Nombre del plan *</span>
          <input
            className="rt-input"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Mantenimiento trimestral"
          />
        </label>
        <label className="block">
          <span className="rt-label">Intervalo</span>
          <select
            className="rt-input"
            value={form.interval}
            onChange={(e) =>
              setForm({ ...form, interval: e.target.value as MaintenanceInterval })
            }
          >
            {(Object.keys(INTERVAL_LABELS) as MaintenanceInterval[]).map((k) => (
              <option key={k} value={k}>
                {INTERVAL_LABELS[k]}
              </option>
            ))}
          </select>
        </label>
        {form.interval === 'custom' && (
          <label className="block">
            <span className="rt-label">Cada cuántos días</span>
            <input
              type="number"
              min={1}
              className="rt-input"
              value={form.custom_interval_days}
              onChange={(e) =>
                setForm({ ...form, custom_interval_days: Number(e.target.value) || 30 })
              }
            />
          </label>
        )}
        <label className="block">
          <span className="rt-label">Tarifa por visita</span>
          <input
            type="number"
            min={0}
            className="rt-input"
            value={form.amount_per_visit || ''}
            onChange={(e) =>
              setForm({ ...form, amount_per_visit: Number(e.target.value) || 0 })
            }
          />
        </label>
        <label className="block">
          <span className="rt-label">Inicio del contrato</span>
          <input
            type="date"
            className="rt-input"
            value={form.start_date.slice(0, 10)}
            onChange={(e) => setForm({ ...form, start_date: e.target.value })}
          />
        </label>
        <label className="block">
          <span className="rt-label">Próxima visita</span>
          <input
            type="date"
            className="rt-input"
            value={form.next_due_date.slice(0, 10)}
            onChange={(e) => setForm({ ...form, next_due_date: e.target.value })}
          />
        </label>
        <label className="block">
          <span className="rt-label">Fin del contrato (opcional)</span>
          <input
            type="date"
            className="rt-input"
            value={form.end_date?.slice(0, 10) ?? ''}
            onChange={(e) =>
              setForm({ ...form, end_date: e.target.value ? e.target.value : null })
            }
          />
        </label>
        <label className="flex items-center gap-2 pt-6">
          <input
            type="checkbox"
            checked={visitsLimited}
            onChange={(e) => {
              setVisitsLimited(e.target.checked);
              if (!e.target.checked) setForm({ ...form, visits_included: null });
            }}
          />
          <span className="text-sm text-ink-600">Limitar número de visitas</span>
        </label>
        {visitsLimited && (
          <label className="block">
            <span className="rt-label">Visitas incluidas</span>
            <input
              type="number"
              min={1}
              className="rt-input"
              value={form.visits_included ?? 1}
              onChange={(e) =>
                setForm({ ...form, visits_included: Math.max(1, Number(e.target.value) || 1) })
              }
            />
          </label>
        )}
        <label className="block sm:col-span-2">
          <span className="rt-label">Notas</span>
          <textarea
            className="rt-input min-h-[64px]"
            rows={2}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </label>
      </div>

      <div className="adm-actions">
        <button type="button" className="rt-btn-primary adm-btn" disabled={busy} onClick={() => void save()}>
          {editId ? 'Guardar cambios' : 'Crear contrato'}
        </button>
        {editId && (
          <button type="button" className="rt-btn-secondary adm-btn" onClick={resetForm}>
            Cancelar edición
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <p className="adm-empty">No hay contratos en este filtro.</p>
      ) : (
        <div className="adm-list-rows">
          {filtered.map((r) => (
            <div
              key={r.id}
              className="adm-list-row"
              style={{
                borderLeft: `3px solid ${r.overdue ? '#f43f5e' : r.dueSoon ? '#f59e0b' : 'transparent'}`,
              }}
            >
              <div className="adm-list-row__main">
                <span className="adm-list-row__title">{r.title}</span>
                <span className="adm-list-row__sub">{customerName(r.customer_id)}</span>
                <span className="adm-list-row__sub">
                  {INTERVAL_LABELS[r.interval]} · Próxima: {r.next_due_date.slice(0, 10)}
                  {r.amount_per_visit > 0 ? ` · ${formatMoney(r.amount_per_visit)}` : ''}
                </span>
                <span
                  className={`adm-badge ${
                    r.overdue ? 'adm-badge--bad' : r.dueSoon ? 'adm-badge--warn' : 'adm-badge--ink'
                  }`}
                  style={{ marginTop: 4 }}
                >
                  {r.effectiveStatus}
                  {r.overdue ? ' · vencido' : r.daysUntilDue >= 0 ? ` · en ${r.daysUntilDue} d` : ''}
                </span>
              </div>
              <div className="flex flex-wrap gap-1 justify-end">
                {r.effectiveStatus === 'active' && (
                  <>
                    <button
                      type="button"
                      className="rt-btn-secondary adm-btn adm-btn--sm"
                      onClick={() => void visitDone(r.id)}
                      disabled={busy}
                    >
                      Visita
                    </button>
                    <button
                      type="button"
                      className="rt-btn-secondary adm-btn adm-btn--sm"
                      onClick={() => remindWa(r)}
                    >
                      WA
                    </button>
                    <button
                      type="button"
                      className="rt-btn-secondary adm-btn adm-btn--sm"
                      onClick={() => void setStatus(r.id, 'paused')}
                    >
                      Pausar
                    </button>
                  </>
                )}
                {r.status === 'paused' && (
                  <button
                    type="button"
                    className="rt-btn-secondary adm-btn adm-btn--sm"
                    onClick={() => void setStatus(r.id, 'active')}
                  >
                    Reanudar
                  </button>
                )}
                <button
                  type="button"
                  className="rt-btn-secondary adm-btn adm-btn--sm"
                  onClick={() => startEdit(r)}
                >
                  Editar
                </button>
                <button
                  type="button"
                  className="adm-btn adm-btn--sm text-rose-600"
                  style={{ border: 'none', background: 'none', fontWeight: 800 }}
                  onClick={() => {
                    if (!confirm(`¿Eliminar «${r.title}»?`)) return;
                    void deleteMaintenanceContract(orgId, r.id).then(() => {
                      load();
                      onToast('Contrato eliminado');
                    });
                  }}
                >
                  Quitar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminSection>
  );
}
