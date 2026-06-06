import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '../../types/database';
import { listMessages, sendMessage } from '../../services/chat';

interface Props {
  token: string;
  /** Quién soy yo en esta conversación (alinea mis mensajes a la derecha). */
  self: ChatMessage['sender'];
  /** Texto del placeholder del campo. */
  placeholder?: string;
  /** ms entre refrescos automáticos (0 = sin polling). */
  pollMs?: number;
}

function clock(iso: string): string {
  try {
    return new Date(iso).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' });
  } catch {
    return '';
  }
}

export function ChatThread({ token, self, placeholder = 'Escribe un mensaje…', pollMs = 12000 }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const refresh = useCallback(async () => {
    if (!token) return;
    const rows = await listMessages(token);
    setMessages(rows);
    setLoaded(true);
  }, [token]);

  useEffect(() => {
    void refresh();
    if (!pollMs) return;
    const id = window.setInterval(() => void refresh(), pollMs);
    return () => window.clearInterval(id);
  }, [refresh, pollMs]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  async function send() {
    const clean = text.trim();
    if (!clean || busy) return;
    setBusy(true);
    const optimistic: ChatMessage = {
      id: `tmp-${Date.now()}`,
      sender: self,
      text: clean,
      created_at: new Date().toISOString(),
    };
    setMessages((p) => [...p, optimistic]);
    setText('');
    try {
      await sendMessage(token, self, clean);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col">
      <div className="max-h-80 min-h-[10rem] space-y-2 overflow-y-auto rounded-xl bg-slate-50 p-3">
        {!loaded && <p className="py-6 text-center text-sm text-slate-400">Cargando conversación…</p>}
        {loaded && messages.length === 0 && (
          <p className="py-6 text-center text-sm text-slate-400">
            Aún no hay mensajes. Escribe el primero.
          </p>
        )}
        {messages.map((m) => {
          const mine = m.sender === self;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm shadow-sm ${
                  mine ? 'bg-emerald-600 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200'
                }`}
              >
                <p className="whitespace-pre-wrap break-words">{m.text}</p>
                <p className={`mt-1 text-[10px] ${mine ? 'text-emerald-100' : 'text-slate-400'}`}>
                  {m.sender === 'shop' ? 'Taller' : 'Cliente'} · {clock(m.created_at)}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <div className="mt-2 flex gap-2">
        <input
          className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          placeholder={placeholder}
          maxLength={2000}
        />
        <button
          type="button"
          onClick={() => void send()}
          disabled={busy || !text.trim()}
          className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
        >
          Enviar
        </button>
      </div>
    </div>
  );
}
