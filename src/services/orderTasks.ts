import { isFirestoreActive } from '../lib/firebase';
import { fbCreate, fbListWhere, fbUpdate, genId, nowIso, sortByDesc } from '../lib/firestore';
import type { OrderTask, TaskStatus } from '../types/tasks';

const TASKS = 'order_tasks';
const LOCAL_KEY = 'reparatech-local-db';

function loadTasks(): OrderTask[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? ((JSON.parse(raw) as { order_tasks?: OrderTask[] }).order_tasks ?? []) : [];
  } catch {
    return [];
  }
}

function saveTasks(rows: OrderTask[]): void {
  const raw = localStorage.getItem(LOCAL_KEY);
  const base = raw ? JSON.parse(raw) : {};
  localStorage.setItem(LOCAL_KEY, JSON.stringify({ ...base, order_tasks: rows }));
}

export async function listOrgTasks(orgId: string, orderId?: string): Promise<OrderTask[]> {
  if (isFirestoreActive()) {
    const conds: [string, '==', unknown][] = [['organization_id', '==', orgId]];
    if (orderId) conds.push(['order_id', '==', orderId]);
    return sortByDesc(await fbListWhere<OrderTask>(TASKS, conds), 'created_at');
  }
  return loadTasks()
    .filter((t) => t.organization_id === orgId && (!orderId || t.order_id === orderId))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function addOrderTask(params: {
  organizationId: string;
  orderId?: string | null;
  orderNumber?: string | null;
  title: string;
  assignee: string;
  dueAt?: string | null;
}): Promise<OrderTask> {
  const row = {
    organization_id: params.organizationId,
    order_id: params.orderId ?? null,
    order_number: params.orderNumber ?? null,
    title: params.title.trim(),
    assignee: params.assignee.trim() || 'Equipo',
    status: 'pendiente' as TaskStatus,
    due_at: params.dueAt ?? null,
    completed_at: null,
  };
  if (isFirestoreActive()) {
    return (await fbCreate(TASKS, row)) as unknown as OrderTask;
  }
  const task: OrderTask = { id: genId(), ...row, created_at: nowIso() };
  const all = loadTasks();
  all.unshift(task);
  saveTasks(all);
  return task;
}

export async function setTaskStatus(taskId: string, status: TaskStatus): Promise<void> {
  const patch = {
    status,
    completed_at: status === 'hecha' ? nowIso() : null,
  };
  if (isFirestoreActive()) {
    await fbUpdate(TASKS, taskId, patch);
    return;
  }
  const all = loadTasks();
  const idx = all.findIndex((t) => t.id === taskId);
  if (idx >= 0) {
    all[idx] = { ...all[idx], ...patch };
    saveTasks(all);
  }
}
