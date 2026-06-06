import {
  addMaintenanceInterval,
  contractEffectiveStatus,
  daysUntil,
  isContractDue,
  isContractOverdue,
  todayIso,
} from '../lib/maintenanceSchedule';
import { isFirestoreActive } from '../lib/firebase';
import { fbCreate, fbDelete, fbGet, fbListWhere, fbUpdate, genId, nowIso } from '../lib/firestore';
import type {
  MaintenanceContract,
  MaintenanceContractInput,
  MaintenanceContractStatus,
} from '../types/maintenance';
import type { Customer } from '../types/database';

const COL = 'maintenance_contracts';

function storageKey(orgId: string): string {
  return `reparatech-maintenance-${orgId}`;
}

function loadLocal(orgId: string): MaintenanceContract[] {
  try {
    const raw = localStorage.getItem(storageKey(orgId));
    if (raw) return JSON.parse(raw) as MaintenanceContract[];
  } catch {
    /* ignore */
  }
  return [];
}

function saveLocal(orgId: string, rows: MaintenanceContract[]): void {
  localStorage.setItem(storageKey(orgId), JSON.stringify(rows));
}

export interface MaintenanceContractRow extends MaintenanceContract {
  effectiveStatus: MaintenanceContractStatus;
  daysUntilDue: number;
  overdue: boolean;
  dueSoon: boolean;
}

function enrich(c: MaintenanceContract): MaintenanceContractRow {
  const effectiveStatus = contractEffectiveStatus(c);
  const d = daysUntil(c.next_due_date);
  return {
    ...c,
    effectiveStatus,
    daysUntilDue: d,
    overdue: isContractOverdue(c),
    dueSoon: isContractDue(c, 14) && d >= 0,
  };
}

export async function listMaintenanceContracts(orgId: string): Promise<MaintenanceContractRow[]> {
  let rows: MaintenanceContract[];
  if (isFirestoreActive()) {
    rows = await fbListWhere<MaintenanceContract>(COL, [['organization_id', '==', orgId]]);
  } else {
    rows = loadLocal(orgId);
  }
  return rows
    .map(enrich)
    .sort((a, b) => a.next_due_date.localeCompare(b.next_due_date));
}

export async function listDueMaintenanceContracts(
  orgId: string,
  withinDays = 14,
): Promise<MaintenanceContractRow[]> {
  const all = await listMaintenanceContracts(orgId);
  return all.filter((c) => c.effectiveStatus === 'active' && c.daysUntilDue <= withinDays);
}

export async function getMaintenanceContract(id: string): Promise<MaintenanceContract | null> {
  if (isFirestoreActive()) {
    return fbGet<MaintenanceContract>(COL, id);
  }
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith('reparatech-maintenance-')) continue;
    const hit = loadLocal(key.replace('reparatech-maintenance-', '')).find((c) => c.id === id);
    if (hit) return hit;
  }
  return null;
}

export async function upsertMaintenanceContract(
  orgId: string,
  input: MaintenanceContractInput,
  id?: string,
): Promise<MaintenanceContract> {
  const t = nowIso();
  const start = input.start_date.slice(0, 10);
  const nextDue = (input.next_due_date || start).slice(0, 10);
  const payload = {
    organization_id: orgId,
    customer_id: input.customer_id,
    device_id: input.device_id ?? null,
    title: input.title.trim(),
    interval: input.interval,
    custom_interval_days: Math.max(1, input.custom_interval_days ?? 30),
    amount_per_visit: Math.max(0, input.amount_per_visit ?? 0),
    start_date: start,
    next_due_date: nextDue,
    end_date: input.end_date?.slice(0, 10) ?? null,
    status: input.status ?? 'active',
    visits_included: input.visits_included ?? null,
    notes: input.notes?.trim() ?? '',
    updated_at: t,
  };

  if (isFirestoreActive()) {
    if (id) {
      const existing = await fbGet<MaintenanceContract>(COL, id);
      await fbUpdate(COL, id, {
        ...payload,
        visits_completed: existing?.visits_completed ?? 0,
        last_visit_at: existing?.last_visit_at ?? null,
      });
      return (await fbGet<MaintenanceContract>(COL, id)) as MaintenanceContract;
    }
    return (await fbCreate(COL, {
      ...payload,
      visits_completed: 0,
      last_visit_at: null,
    })) as unknown as MaintenanceContract;
  }

  const list = loadLocal(orgId);
  if (id) {
    const idx = list.findIndex((c) => c.id === id);
    if (idx < 0) throw new Error('Contrato no encontrado');
    list[idx] = {
      ...list[idx],
      ...payload,
      id,
    };
    saveLocal(orgId, list);
    return list[idx];
  }
  const created: MaintenanceContract = {
    id: genId(),
    ...payload,
    visits_completed: 0,
    last_visit_at: null,
    created_at: t,
  };
  list.push(created);
  saveLocal(orgId, list);
  return created;
}

export async function setMaintenanceContractStatus(
  id: string,
  status: MaintenanceContractStatus,
): Promise<MaintenanceContract> {
  const row = await getMaintenanceContract(id);
  if (!row) throw new Error('Contrato no encontrado');
  return upsertMaintenanceContract(
    row.organization_id,
    {
      customer_id: row.customer_id,
      device_id: row.device_id,
      title: row.title,
      interval: row.interval,
      custom_interval_days: row.custom_interval_days,
      amount_per_visit: row.amount_per_visit,
      start_date: row.start_date,
      next_due_date: row.next_due_date,
      end_date: row.end_date,
      status,
      visits_included: row.visits_included,
      notes: row.notes,
    },
    id,
  );
}

/** Registra una visita realizada y programa la siguiente fecha. */
export async function recordMaintenanceVisit(contractId: string): Promise<MaintenanceContract> {
  const row = await getMaintenanceContract(contractId);
  if (!row) throw new Error('Contrato no encontrado');
  const visitDate = todayIso();
  const next = addMaintenanceInterval(visitDate, row.interval, row.custom_interval_days);
  const visitsCompleted = row.visits_completed + 1;
  let status = row.status;
  if (row.visits_included != null && visitsCompleted >= row.visits_included) {
    status = 'expired';
  }

  const t = nowIso();
  const patch = {
    visits_completed: visitsCompleted,
    last_visit_at: visitDate,
    next_due_date: next,
    status,
    updated_at: t,
  };

  if (isFirestoreActive()) {
    await fbUpdate(COL, contractId, patch);
    return (await fbGet<MaintenanceContract>(COL, contractId)) as MaintenanceContract;
  }

  const list = loadLocal(row.organization_id);
  const idx = list.findIndex((c) => c.id === contractId);
  if (idx < 0) throw new Error('Contrato no encontrado');
  list[idx] = { ...list[idx], ...patch };
  saveLocal(row.organization_id, list);
  return list[idx];
}

export async function deleteMaintenanceContract(orgId: string, id: string): Promise<void> {
  if (isFirestoreActive()) {
    await fbDelete(COL, id);
    return;
  }
  saveLocal(orgId, loadLocal(orgId).filter((c) => c.id !== id));
}

export function buildMaintenanceReminderMessage(
  contract: MaintenanceContract,
  customer: Customer | null,
  workshopName: string,
): string {
  const name = customer?.name?.trim() || 'Cliente';
  const due = contract.next_due_date.slice(0, 10);
  const amount =
    contract.amount_per_visit > 0
      ? `\nTarifa referencia: ${contract.amount_per_visit.toLocaleString('es')}`
      : '';
  return (
    `Hola ${name}.\n\n` +
    `Le recordamos su mantenimiento programado en *${workshopName}*.\n\n` +
    `Plan: ${contract.title}\n` +
    `Próxima fecha: ${due}${amount}\n\n` +
    `Responda este mensaje para agendar su cita.`
  );
}

export function maintenanceReminderWaUrl(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '');
  const num = digits.length === 10 ? `57${digits}` : digits;
  return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
}
