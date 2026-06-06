import { isFirestoreActive } from '../lib/firebase';
import { fbAll, fbCreate } from '../lib/firestore';
import type { ChatMessage } from '../types/database';

/**
 * Chat orden↔cliente. Los mensajes viven en la subcolección pública
 * `shares/{token}/messages` (lectura/escritura por quien tenga el token), de
 * modo que el cliente puede conversar con el taller desde el portal sin login.
 * En modo local se guardan en localStorage.
 */

const MAX_LEN = 2000;
const localKey = (token: string) => `reparatech-chat-${token}`;

function readLocal(token: string): ChatMessage[] {
  try {
    return JSON.parse(localStorage.getItem(localKey(token)) || '[]') as ChatMessage[];
  } catch {
    return [];
  }
}

function writeLocal(token: string, msgs: ChatMessage[]): void {
  try {
    localStorage.setItem(localKey(token), JSON.stringify(msgs));
  } catch {
    /* ignore quota */
  }
}

function byTime(a: ChatMessage, b: ChatMessage): number {
  return (a.created_at || '').localeCompare(b.created_at || '');
}

export async function listMessages(token: string): Promise<ChatMessage[]> {
  if (!token) return [];
  if (isFirestoreActive()) {
    const rows = await fbAll<ChatMessage>(`shares/${token}/messages`).catch(() => [] as ChatMessage[]);
    return rows.sort(byTime);
  }
  return readLocal(token).sort(byTime);
}

export async function sendMessage(
  token: string,
  sender: ChatMessage['sender'],
  text: string,
): Promise<ChatMessage | null> {
  const clean = text.trim().slice(0, MAX_LEN);
  if (!token || !clean) return null;

  if (isFirestoreActive()) {
    const created = await fbCreate(`shares/${token}/messages`, { sender, text: clean });
    return created as unknown as ChatMessage;
  }

  const msg: ChatMessage = {
    id: crypto.randomUUID(),
    sender,
    text: clean,
    created_at: new Date().toISOString(),
  };
  const all = readLocal(token);
  all.push(msg);
  writeLocal(token, all);
  return msg;
}
