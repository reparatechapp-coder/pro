export type TaskStatus = 'pendiente' | 'hecha';

/** Tarea interna del taller (#48) — puede ligarse a una orden o ser general. */
export interface OrderTask {
  id: string;
  organization_id: string;
  order_id: string | null;
  order_number: string | null;
  title: string;
  assignee: string;
  status: TaskStatus;
  due_at: string | null;
  created_at: string;
  completed_at: string | null;
}
