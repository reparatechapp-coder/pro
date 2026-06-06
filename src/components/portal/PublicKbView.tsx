import { useEffect, useState } from 'react';
import type { KnowledgeArticle } from '../../types/knowledge';
import { listPublicKnowledgeArticles } from '../../services/knowledgeBase';
import { ReparaTechAppBrand } from '../brand/ReparaTechAppBrand';

export function PublicKbView() {
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void listPublicKnowledgeArticles()
      .then(setArticles)
      .finally(() => setLoading(false));
  }, []);

  const filtered = articles.filter((a) => {
    const hay = `${a.title} ${a.body} ${a.tags.join(' ')}`.toLowerCase();
    return !q.trim() || hay.includes(q.toLowerCase());
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white px-4 py-5">
        <ReparaTechAppBrand layout="portal" />
        <h1 className="mt-3 text-lg font-bold text-slate-900">Centro de ayuda</h1>
        <p className="text-sm text-slate-500">Guías públicas del taller</p>
        <input
          className="rt-input mt-3 max-w-md"
          placeholder="Buscar…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </header>
      <main className="mx-auto max-w-2xl space-y-3 p-4">
        {loading && <p className="text-sm text-slate-400">Cargando…</p>}
        {!loading && filtered.length === 0 && (
          <p className="text-sm text-slate-500">No hay artículos públicos aún.</p>
        )}
        {filtered.map((a) => (
          <article key={a.id} className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">{a.title}</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{a.body}</p>
            {a.tags.length > 0 && (
              <p className="mt-2 text-[10px] text-slate-400">{a.tags.map((t) => `#${t}`).join(' ')}</p>
            )}
          </article>
        ))}
      </main>
    </div>
  );
}
