import { useCallback, useEffect, useState } from 'react';
import { addOrderTask, listOrgTasks, setTaskStatus } from '../../services/orderTasks';
import { useActiveProfile } from '../../profiles';
import type { OrderTask } from '../../types/tasks';
import type { ServiceOrder } from '../../types/order';

interface Props {
  order: ServiceOrder;
  orgId: string;
  defaultAssignee: string;
  onToast: (msg: string) => void;
}

export function OrderTasksPanel({ order, orgId, defaultAssignee, onToast }: Props) {
  const profile = useActiveProfile();
  const [tasks, setTasks] = useState<OrderTask[]>([]);
  const [title, setTitle] = useState('');
  const [assignee, setAssignee] = useState(defaultAssignee);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    if (!order.dbOrderId) return;
    setTasks(await listOrgTasks(orgId, order.dbOrderId));
  }, [orgId, order.dbOrderId]);

  useEffect(() => {
    setAssignee(defaultAssignee);
    void reload();
  }, [reload, defaultAssignee]);

  if (!order.dbOrderId) {
    return (
      <p className="text-sm text-ink-500">
        Guarda la orden para crear tareas internas ligadas a esta {profile.terms.order}.
      </p>
    );
  }

  async function addTask() {
    if (!title.trim()) return;
    setBusy(true);
    try {
      await addOrderTask({
        organizationId: orgId,
        orderId: order.dbOrderId,
        orderNumber: order.orderNumber,
        title,
        assignee,
      });
      setTitle('');
      await reload();
      onToast('Tarea creada');
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  async function toggle(task: OrderTask) {
    await setTaskStatus(task.id, task.status === 'hecha' ? 'pendiente' : 'hecha');
    await reload();
  }

  const pending = tasks.filter((t) => t.status === 'pendiente');

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <input
          className="rt-input min-w-[160px] flex-1"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ej. Pedir repuesto flex, llamar proveedor"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && title.trim()) void addTask();
          }}
        />
        <input
          className="rt-input w-32"
          value={assignee}
          onChange={(e) => setAssignee(e.target.value)}
          placeholder={profile.terms.technician}
        />
        <button type="button" className="rt-btn-primary" onClick={addTask} disabled={busy || !title.trim()}>
          Tarea
        </button>
      </div>
      {pending.length > 0 && (
        <p className="text-xs font-semibold text-amber-700">{pending.length} pendiente(s)</p>
      )}
      <ul className="space-y-2">
        {tasks.length === 0 && (
          <li className="rounded-xl border border-dashed border-ink-200 px-4 py-4 text-center text-sm text-ink-400">
            Sin tareas para esta orden.
          </li>
        )}
        {tasks.map((t) => (
          <li
            key={t.id}
            className={`flex items-start gap-3 rounded-xl border p-3 ${
              t.status === 'hecha' ? 'border-ink-100 bg-ink-50 opacity-75' : 'border-ink-200 bg-white'
            }`}
          >
            <input
              type="checkbox"
              className="mt-1 h-4 w-4"
              checked={t.status === 'hecha'}
              onChange={() => void toggle(t)}
            />
            <div className="min-w-0 flex-1">
              <p className={`text-sm font-semibold ${t.status === 'hecha' ? 'line-through text-ink-400' : 'text-ink-800'}`}>
                {t.title}
              </p>
              <p className="text-xs text-ink-500">
                → {t.assignee}
                {t.due_at && ` · vence ${new Date(t.due_at).toLocaleDateString('es-CO')}`}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
