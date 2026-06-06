import { useCallback, useEffect, useMemo, useState } from 'react';
import type { KnowledgeArticle } from '../../types/knowledge';
import {
  articleNoteSnippet,
  createKnowledgeArticle,
  deleteKnowledgeArticle,
  ensureKnowledgeSeed,
  filterKnowledgeArticles,
  listKnowledgeArticles,
  updateKnowledgeArticle,
} from '../../services/knowledgeBase';

interface Props {
  orgId: string;
  profileId: string;
  author: string;
  onToast: (msg: string) => void;
  /** Pegar texto en nota técnica de la orden */
  onInsertNote?: (text: string) => void;
  suggest?: { brand?: string; model?: string; failure?: string };
  /** Vista compacta dentro del muro técnico */
  compact?: boolean;
}

const EMPTY_FORM = {
  title: '',
  body: '',
  tags: '',
  device_brand: '',
  device_model: '',
  failure_hint: '',
  visibility: 'internal' as 'internal' | 'public',
};

export function KnowledgeBasePanel({
  orgId,
  profileId,
  author,
  onToast,
  onInsertNote,
  suggest,
  compact = false,
}: Props) {
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const load = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    try {
      await ensureKnowledgeSeed(orgId, profileId, author);
      setArticles(await listKnowledgeArticles(orgId, profileId));
    } finally {
      setLoading(false);
    }
  }, [orgId, profileId, author]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(
    () => filterKnowledgeArticles(articles, query, suggest),
    [articles, query, suggest],
  );

  function openNew() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      failure_hint: suggest?.failure?.slice(0, 120) ?? '',
      device_brand: suggest?.brand ?? '',
      device_model: suggest?.model ?? '',
    });
    setShowForm(true);
  }

  function openEdit(a: KnowledgeArticle) {
    setEditingId(a.id);
    setForm({
      title: a.title,
      body: a.body,
      tags: a.tags.join(', '),
      device_brand: a.device_brand ?? '',
      device_model: a.device_model ?? '',
      failure_hint: a.failure_hint ?? '',
      visibility: a.visibility ?? 'internal',
    });
    setShowForm(true);
  }

  async function saveArticle() {
    if (!form.title.trim() || !form.body.trim()) {
      onToast('Título y contenido son obligatorios');
      return;
    }
    setBusy(true);
    try {
      const tags = form.tags.split(/[,;]+/).map((t) => t.trim()).filter(Boolean);
      if (editingId) {
        await updateKnowledgeArticle(editingId, {
          title: form.title,
          body: form.body,
          tags,
          device_brand: form.device_brand,
          device_model: form.device_model,
          failure_hint: form.failure_hint,
          visibility: form.visibility,
        });
        onToast('Artículo actualizado');
      } else {
        await createKnowledgeArticle({
          organization_id: orgId,
          profile_id: profileId,
          title: form.title,
          body: form.body,
          tags,
          device_brand: form.device_brand,
          device_model: form.device_model,
          failure_hint: form.failure_hint,
          visibility: form.visibility,
          author,
        });
        onToast('Artículo creado');
      }
      setShowForm(false);
      setForm(EMPTY_FORM);
      await load();
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error al guardar');
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!confirm('¿Eliminar este artículo de la base de conocimiento?')) return;
    setBusy(true);
    try {
      await deleteKnowledgeArticle(id);
      onToast('Artículo eliminado');
      await load();
    } catch (e) {
      onToast(e instanceof Error ? e.message : 'Error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      <div className="flex flex-wrap items-center gap-2">
        <input
          className="rt-input min-w-[12rem] flex-1"
          placeholder="Buscar por falla, modelo, tag…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="button" className="rt-btn-secondary shrink-0 text-sm" onClick={openNew}>
          + Artículo
        </button>
      </div>

      {suggest?.failure && !query && (
        <p className="text-[11px] text-ink-500">
          Sugerencias según falla declarada: <strong className="text-ink-700">{suggest.failure}</strong>
        </p>
      )}

      {showForm && (
        <div className="rounded-xl border border-brand-200 bg-brand-50/40 p-4 space-y-3">
          <p className="text-sm font-bold text-ink-800">{editingId ? 'Editar artículo' : 'Nuevo artículo'}</p>
          <input
            className="rt-input w-full"
            placeholder="Título (ej. Puerto sulfatado)"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          />
          <textarea
            className="rt-input min-h-[100px] w-full"
            placeholder="Procedimiento, cotización, riesgos…"
            value={form.body}
            onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              className="rt-input"
              placeholder="Tags (coma)"
              value={form.tags}
              onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
            />
            <input
              className="rt-input"
              placeholder="Palabras de falla (búsqueda)"
              value={form.failure_hint}
              onChange={(e) => setForm((f) => ({ ...f, failure_hint: e.target.value }))}
            />
            <input
              className="rt-input"
              placeholder="Marca (opcional)"
              value={form.device_brand}
              onChange={(e) => setForm((f) => ({ ...f, device_brand: e.target.value }))}
            />
            <input
              className="rt-input"
              placeholder="Modelo (opcional)"
              value={form.device_model}
              onChange={(e) => setForm((f) => ({ ...f, device_model: e.target.value }))}
            />
            <label className="block sm:col-span-2">
              <span className="rt-label">Visibilidad</span>
              <select
                className="rt-input"
                value={form.visibility}
                onChange={(e) =>
                  setForm((f) => ({ ...f, visibility: e.target.value as 'internal' | 'public' }))
                }
              >
                <option value="internal">Solo equipo (interno)</option>
                <option value="public">Público (centro de ayuda #/kb)</option>
              </select>
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="rt-btn-primary text-sm" onClick={saveArticle} disabled={busy}>
              {busy ? 'Guardando…' : 'Guardar'}
            </button>
            <button
              type="button"
              className="rt-btn-ghost text-sm"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-ink-400">Cargando base…</p>
      ) : filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ink-200 px-4 py-5 text-center text-sm text-ink-400">
          Sin artículos. Crea el primero con procedimientos que el equipo repita a diario.
        </p>
      ) : (
        <ul className="space-y-2">
          {filtered.map((a) => (
            <li key={a.id} className="rounded-xl border border-ink-100 bg-white p-3 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-ink-800">{a.title}</p>
                  {a.tags.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {a.tags.map((t) => (
                        <span
                          key={t}
                          className="rounded-full bg-ink-100 px-2 py-0.5 text-[10px] font-bold uppercase text-ink-500"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 flex-wrap gap-1">
                  {onInsertNote && (
                    <button
                      type="button"
                      className="rt-btn-secondary px-2 py-1 text-[11px]"
                      onClick={() => {
                        onInsertNote(articleNoteSnippet(a));
                        onToast('Texto listo — revisa la nota técnica');
                      }}
                    >
                      Usar en nota
                    </button>
                  )}
                  <button
                    type="button"
                    className="rt-btn-ghost px-2 py-1 text-[11px]"
                    onClick={() => openEdit(a)}
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    className="rt-btn-ghost px-2 py-1 text-[11px] text-red-600"
                    onClick={() => void remove(a.id)}
                  >
                    Eliminar
                  </button>
                </div>
              </div>
              <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm text-ink-600">{a.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
