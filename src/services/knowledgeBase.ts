import { isFirestoreActive } from '../lib/firebase';
import { fbCreate, fbDelete, fbListWhere, fbUpdate, genId, nowIso, sortByDesc } from '../lib/firestore';
import type { KnowledgeArticle, KnowledgeArticleInput } from '../types/knowledge';

const COL = 'knowledge_articles';
const LOCAL_KEY = 'reparatech-local-db';

function loadRows(): KnowledgeArticle[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? ((JSON.parse(raw) as { knowledge_articles?: KnowledgeArticle[] }).knowledge_articles ?? []) : [];
  } catch {
    return [];
  }
}

function saveRows(rows: KnowledgeArticle[]): void {
  const raw = localStorage.getItem(LOCAL_KEY);
  const base = raw ? JSON.parse(raw) : {};
  localStorage.setItem(LOCAL_KEY, JSON.stringify({ ...base, knowledge_articles: rows }));
}

const SEED: Record<string, Omit<KnowledgeArticleInput, 'organization_id' | 'author'>[]> = {
  electronicos: [
    {
      profile_id: 'electronicos',
      title: 'Puerto de carga sulfatado (USB-C / Lightning)',
      body:
        'Síntomas: no carga, carga intermitente, calienta el cable.\n' +
        'Procedimiento: medir continuidad en VBUS/D+/D-, limpiar con alcohol isopropílico, microsoldadura si el pad está levantado.\n' +
        'Cotizar: flex de carga + mano de obra. Avisar riesgo de daño en placa si hubo líquido.',
      tags: ['carga', 'puerto', 'flex'],
      failure_hint: 'no carga sulfatación puerto',
      device_brand: '',
      device_model: '',
    },
    {
      profile_id: 'electronicos',
      title: 'Pantalla negra con sonido (backlight / IC)',
      body:
        'Verificar si hay imagen con linterna. Si hay imagen: backlight o driver.\n' +
        'Si no hay imagen: revisar flex display, reinicio forzado, reprogramación si aplica.\n' +
        'Documentar si el cliente reportó golpe o humedad.',
      tags: ['pantalla', 'display', 'backlight'],
      failure_hint: 'pantalla negra sin imagen',
    },
    {
      profile_id: 'electronicos',
      title: 'Equipo mojado — protocolo recepción',
      body:
        'No encender. Foto del líquido corrosivo. Desarmar y secar 24–48h.\n' +
        'Presupuesto: limpieza ultrasónica + revisión de cortos. Sin garantía de éxito.\n' +
        'Cláusula de riesgo en acta.',
      tags: ['humedad', 'líquido', 'corrosión'],
      failure_hint: 'mojado agua humedad líquido',
    },
  ],
  'taller-vehiculos': [
    {
      profile_id: 'taller-vehiculos',
      title: 'Check engine intermitente — lectura OBD',
      body:
        'Escanear códigos y freeze frame. Revisar gasolina mala, bujías, sensor MAP/MAF.\n' +
        'Registrar kilometraje y último servicio. Cotizar diagnóstico formal si el cliente no aprueba repuesto de inmediato.',
      tags: ['obd', 'motor', 'diagnóstico'],
      failure_hint: 'check engine luz motor',
    },
  ],
  electrodomesticos: [
    {
      profile_id: 'electrodomesticos',
      title: 'Nevera no enfría — flujo básico',
      body:
        'Verificar termostato, compresor arranca, ventilador evaporador, escarcha en evaporador (fuga o sello).\n' +
        'Medir amperaje del compresor. No prometer recarga de gas sin prueba de fuga.',
      tags: ['nevera', 'refrigeración'],
      failure_hint: 'no enfría nevera refrigerador',
    },
  ],
  garantias: [
    {
      profile_id: 'garantias',
      title: 'Ingreso por garantía — validación',
      body:
        'Verificar factura, fecha de compra y política del fabricante.\n' +
        'Fotografiar serie. Si la falla no está cubierta, pasar a presupuesto de reparación con acta separada.',
      tags: ['garantía', 'fabricante'],
      failure_hint: 'garantía devolución fabricante',
    },
  ],
};

export async function ensureKnowledgeSeed(orgId: string, profileId: string, author: string): Promise<void> {
  const existing = await listKnowledgeArticles(orgId, profileId);
  if (existing.length > 0) return;
  const templates = SEED[profileId] ?? SEED.electronicos;
  for (const t of templates) {
    await createKnowledgeArticle({ ...t, organization_id: orgId, author });
  }
}

export async function listKnowledgeArticles(
  orgId: string,
  profileId: string,
): Promise<KnowledgeArticle[]> {
  if (isFirestoreActive()) {
    const rows = await fbListWhere<KnowledgeArticle>(COL, [
      ['organization_id', '==', orgId],
      ['profile_id', '==', profileId],
    ]);
    return sortByDesc(rows, 'updated_at');
  }
  return loadRows()
    .filter((a) => a.organization_id === orgId && a.profile_id === profileId)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

export async function createKnowledgeArticle(
  input: KnowledgeArticleInput,
): Promise<KnowledgeArticle> {
  const row = {
    organization_id: input.organization_id,
    profile_id: input.profile_id,
    title: input.title.trim(),
    body: input.body.trim(),
    tags: input.tags.map((t) => t.trim().toLowerCase()).filter(Boolean),
    device_brand: input.device_brand?.trim() || '',
    device_model: input.device_model?.trim() || '',
    failure_hint: input.failure_hint?.trim().toLowerCase() || '',
    author: input.author || 'Equipo',
    visibility: input.visibility ?? 'internal',
  };
  if (isFirestoreActive()) {
    return (await fbCreate(COL, row)) as unknown as KnowledgeArticle;
  }
  const t = nowIso();
  const article: KnowledgeArticle = { id: genId(), ...row, created_at: t, updated_at: t };
  const all = loadRows();
  all.unshift(article);
  saveRows(all);
  return article;
}

export async function updateKnowledgeArticle(
  id: string,
  patch: Partial<
    Pick<
      KnowledgeArticle,
      'title' | 'body' | 'tags' | 'device_brand' | 'device_model' | 'failure_hint' | 'visibility'
    >
  >,
): Promise<void> {
  const normalized = {
    ...patch,
    ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
    ...(patch.body !== undefined ? { body: patch.body.trim() } : {}),
    ...(patch.tags !== undefined
      ? { tags: patch.tags.map((t) => t.trim().toLowerCase()).filter(Boolean) }
      : {}),
    ...(patch.failure_hint !== undefined ? { failure_hint: patch.failure_hint.trim().toLowerCase() } : {}),
  };
  if (isFirestoreActive()) {
    await fbUpdate(COL, id, normalized);
    return;
  }
  const all = loadRows();
  const idx = all.findIndex((a) => a.id === id);
  if (idx >= 0) {
    all[idx] = { ...all[idx], ...normalized, updated_at: nowIso() };
    saveRows(all);
  }
}

export async function deleteKnowledgeArticle(id: string): Promise<void> {
  if (isFirestoreActive()) {
    await fbDelete(COL, id);
    return;
  }
  saveRows(loadRows().filter((a) => a.id !== id));
}

/** Búsqueda local sobre título, cuerpo, tags y pistas. */
export function filterKnowledgeArticles(
  articles: KnowledgeArticle[],
  query: string,
  context?: { brand?: string; model?: string; failure?: string },
): KnowledgeArticle[] {
  const q = query.trim().toLowerCase();
  const ctxTokens = [
    context?.brand,
    context?.model,
    context?.failure,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  function score(a: KnowledgeArticle): number {
    let s = 0;
    const hay = `${a.title} ${a.body} ${a.tags.join(' ')} ${a.failure_hint} ${a.device_brand} ${a.device_model}`.toLowerCase();
    if (q) {
      if (a.title.toLowerCase().includes(q)) s += 8;
      if (hay.includes(q)) s += 4;
      for (const word of q.split(/\s+/)) {
        if (word.length > 2 && hay.includes(word)) s += 2;
      }
    }
    if (ctxTokens) {
      if (a.failure_hint && ctxTokens.includes(a.failure_hint.split(' ')[0] ?? '')) s += 3;
      for (const word of ctxTokens.split(/\s+/)) {
        if (word.length > 3 && hay.includes(word)) s += 2;
      }
      if (context?.brand && a.device_brand && a.device_brand.toLowerCase() === context.brand.toLowerCase()) {
        s += 5;
      }
    }
    return s;
  }

  const ranked = [...articles]
    .map((a) => ({ a, s: score(a) }))
    .filter(({ s }) => (q || ctxTokens ? s > 0 : true))
    .sort((x, y) => y.s - x.s || y.a.updated_at.localeCompare(x.a.updated_at));

  return ranked.map(({ a }) => a);
}

export function articleNoteSnippet(article: KnowledgeArticle): string {
  return `[KB] ${article.title}\n${article.body}`;
}

/** Artículos marcados públicos (F33) — todos los orgs en local; filtro en Firebase si aplica. */
export async function listPublicKnowledgeArticles(): Promise<KnowledgeArticle[]> {
  if (isFirestoreActive()) {
    const rows = await fbListWhere<KnowledgeArticle>(COL, [['visibility', '==', 'public']]);
    return sortByDesc(rows, 'updated_at');
  }
  return loadRows()
    .filter((a) => a.visibility === 'public')
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}
