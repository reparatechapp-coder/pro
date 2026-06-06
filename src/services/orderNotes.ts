import { isFirestoreActive } from '../lib/firebase';
import { fbCreate, fbListWhere, sortByDesc } from '../lib/firestore';
import type { OrderNote } from '../types/database';

const NOTES = 'order_notes';
const LOCAL_KEY = 'reparatech-local-db';

function loadNotes(): OrderNote[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return [];
    return (JSON.parse(raw) as { order_notes?: OrderNote[] }).order_notes ?? [];
  } catch {
    return [];
  }
}

function saveNotes(notes: OrderNote[]): void {
  const raw = localStorage.getItem(LOCAL_KEY);
  const base = raw ? JSON.parse(raw) : {};
  localStorage.setItem(LOCAL_KEY, JSON.stringify({ ...base, order_notes: notes }));
}

/** Nota técnica interna (no visible para el cliente). */
export async function addOrderNote(params: {
  organizationId: string;
  orderId: string;
  author: string;
  text: string;
}): Promise<OrderNote> {
  const row = {
    organization_id: params.organizationId,
    order_id: params.orderId,
    author: params.author || 'Técnico',
    text: params.text.trim(),
  };
  if (isFirestoreActive()) {
    const created = (await fbCreate(NOTES, row)) as unknown as OrderNote;
    return created;
  }
  const note: OrderNote = { id: crypto.randomUUID(), ...row, created_at: new Date().toISOString() };
  const notes = loadNotes();
  notes.unshift(note);
  saveNotes(notes);
  return note;
}

export async function listOrderNotes(organizationId: string, orderId: string): Promise<OrderNote[]> {
  if (isFirestoreActive()) {
    const rows = await fbListWhere<OrderNote>(NOTES, [
      ['organization_id', '==', organizationId],
      ['order_id', '==', orderId],
    ]);
    return sortByDesc(rows, 'created_at');
  }
  return loadNotes().filter((n) => n.order_id === orderId);
}
