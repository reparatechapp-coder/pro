import { useMemo } from 'react';
import { DEFAULT_PDF_CLAUSES } from '../../types/workshop';
import { newClauseBlock, parsePdfClauses, serializePdfClauses, type PdfClauseBlock } from '../../lib/pdfClauses';

interface Props {
  value: string;
  onChange: (serialized: string) => void;
}

export function PdfClausesEditor({ value, onChange }: Props) {
  const blocks = useMemo(() => {
    const parsed = parsePdfClauses(value);
    return parsed.length > 0 ? parsed : [newClauseBlock()];
  }, [value]);

  const commit = (next: PdfClauseBlock[]) => onChange(serializePdfClauses(next));

  const patchBlock = (id: string, patch: Partial<PdfClauseBlock>) => {
    commit(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const removeBlock = (id: string) => {
    if (blocks.length <= 1) return;
    commit(blocks.filter((b) => b.id !== id));
  };

  const moveBlock = (id: string, dir: -1 | 1) => {
    const i = blocks.findIndex((b) => b.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= blocks.length) return;
    const next = [...blocks];
    [next[i], next[j]] = [next[j], next[i]];
    commit(next);
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-ink-500">
        Cada bloque es una cláusula numerada en el PDF. Usa un <strong>título</strong> (ej. GARANTÍA DEL
        SERVICIO) seguido de dos puntos y el texto legal. Puedes usar variables:{' '}
        <code className="text-[10px]">{'{{workshopName}}'}</code>,{' '}
        <code className="text-[10px]">{'{{warrantyDays}}'}</code>,{' '}
        <code className="text-[10px]">{'{{pickupDays}}'}</code>,{' '}
        <code className="text-[10px]">{'{{orderNumber}}'}</code>.
      </p>
      {blocks.map((b, idx) => (
        <div key={b.id} className="rounded-xl border border-ink-200 bg-ink-50/80 p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wide text-ink-400">
              Bloque {idx + 1}
            </span>
            <div className="flex gap-1">
              <button
                type="button"
                className="rt-btn-secondary px-2 py-1 text-xs"
                disabled={idx === 0}
                onClick={() => moveBlock(b.id, -1)}
                aria-label="Subir bloque"
              >
                ↑
              </button>
              <button
                type="button"
                className="rt-btn-secondary px-2 py-1 text-xs"
                disabled={idx === blocks.length - 1}
                onClick={() => moveBlock(b.id, 1)}
                aria-label="Bajar bloque"
              >
                ↓
              </button>
              <button
                type="button"
                className="rt-btn-secondary px-2 py-1 text-xs text-rose-700"
                disabled={blocks.length <= 1}
                onClick={() => removeBlock(b.id)}
              >
                Quitar
              </button>
            </div>
          </div>
          <label className="block">
            <span className="rt-label">Título (opcional)</span>
            <input
              className="rt-input text-sm"
              placeholder="Ej. GARANTÍA"
              value={b.title}
              onChange={(e) => patchBlock(b.id, { title: e.target.value })}
            />
          </label>
          <label className="block">
            <span className="rt-label">Texto</span>
            <textarea
              className="rt-input min-h-[72px] resize-y text-sm"
              value={b.body}
              onChange={(e) => patchBlock(b.id, { body: e.target.value })}
            />
          </label>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="rt-btn-secondary text-sm"
          onClick={() => commit([...blocks, newClauseBlock()])}
        >
          + Añadir bloque
        </button>
        <button
          type="button"
          className="text-sm font-bold text-accent-blue"
          onClick={() => onChange(DEFAULT_PDF_CLAUSES)}
        >
          Restaurar plantilla
        </button>
      </div>
    </div>
  );
}
