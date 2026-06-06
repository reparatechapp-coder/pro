/** Bloque de texto legal en el PDF de recepción (F46). */

export interface PdfClauseBlock {
  id: string;
  /** Título en mayúsculas (ej. GARANTÍA). Vacío = párrafo sin encabezado. */
  title: string;
  body: string;
}

const TITLE_LINE_RE = /^([A-ZÁÉÍÓÚÑ0-9][A-ZÁÉÍÓÚÑ0-9\s\/\-\.]{1,80}):\s*(.*)$/u;

function parseChunk(chunk: string, index: number): PdfClauseBlock {
  const m = chunk.match(TITLE_LINE_RE);
  if (m) {
    return {
      id: `clause-${index}`,
      title: m[1].trim(),
      body: m[2].trim(),
    };
  }
  return { id: `clause-${index}`, title: '', body: chunk };
}

/** Divide un bloque largo en varios si hay títulos «MATERIA:» en líneas sucesivas. */
function splitChunkByTitleLines(chunk: string): string[] {
  const lines = chunk.split('\n');
  const blocks: string[] = [];
  let current: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const isNewTitle = TITLE_LINE_RE.test(trimmed);
    if (isNewTitle && current.length > 0) {
      blocks.push(current.join('\n').trim());
      current = [trimmed];
    } else {
      current.push(trimmed);
    }
  }
  if (current.length) blocks.push(current.join('\n').trim());
  return blocks.length ? blocks : [chunk];
}

export function parsePdfClauses(raw: string): PdfClauseBlock[] {
  const text = raw?.trim() ?? '';
  if (!text) return [];

  let chunks = text.split(/\n\n+/).map((s) => s.trim()).filter(Boolean);

  if (chunks.length === 1) {
    const split = splitChunkByTitleLines(chunks[0]);
    if (split.length > 1) chunks = split;
  } else {
    chunks = chunks.flatMap((c) => {
      const inner = splitChunkByTitleLines(c);
      return inner.length > 1 ? inner : [c];
    });
  }

  return chunks.map((chunk, i) => parseChunk(chunk, i));
}

export function serializePdfClauses(blocks: PdfClauseBlock[]): string {
  return blocks
    .map((b) => {
      const body = b.body.trim();
      if (!body) return '';
      const title = b.title.trim();
      return title ? `${title}: ${body}` : body;
    })
    .filter(Boolean)
    .join('\n\n');
}

export function newClauseBlock(): PdfClauseBlock {
  return { id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, title: '', body: '' };
}
