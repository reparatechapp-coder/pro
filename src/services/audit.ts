import { isFirestoreActive } from '../lib/firebase';
import { mergeLocalStorageJson } from '../lib/safeStorage';
import { fbCreate, fbListWhere, sortByDesc } from '../lib/firestore';
import type { OrderEvent, OrderEventType } from '../types/audit';

const EVENTS = 'order_events';
const LOCAL_KEY = 'reparatech-local-db';

function uuid(): string {
  return crypto.randomUUID();
}

function loadEvents(): OrderEvent[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return [];
    return (JSON.parse(raw) as { order_events?: OrderEvent[] }).order_events ?? [];
  } catch {
    return [];
  }
}

function saveEvents(events: OrderEvent[]): void {
  mergeLocalStorageJson(LOCAL_KEY, { order_events: events });
}

export async function logOrderEvent(params: {
  organizationId: string;
  orderId: string;
  userId: string | null;
  eventType: OrderEventType;
  description?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const row = {
    organization_id: params.organizationId,
    order_id: params.orderId,
    user_id: params.userId,
    event_type: params.eventType,
    description: params.description ?? '',
    metadata: params.metadata ?? {},
  };

  if (isFirestoreActive()) {
    try {
      await fbCreate(EVENTS, row);
    } catch (e) {
      console.warn('audit', e instanceof Error ? e.message : e);
    }
    return;
  }

  const events = loadEvents();
  events.unshift({ id: uuid(), ...row, created_at: new Date().toISOString() });
  if (events.length > 5000) events.length = 5000;
  saveEvents(events);
}

export async function listOrderEvents(organizationId: string, orderId: string): Promise<OrderEvent[]> {
  if (isFirestoreActive()) {
    const rows = await fbListWhere<OrderEvent>(EVENTS, [
      ['organization_id', '==', organizationId],
      ['order_id', '==', orderId],
    ]);
    return sortByDesc(rows, 'created_at');
  }
  return loadEvents().filter((e) => e.order_id === orderId);
}
