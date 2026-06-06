import { useEffect, useMemo, useRef, useState } from 'react';

interface Props {
  id?: string;
  models: string[];
  value: string;
  disabled?: boolean;
  placeholder?: string;
  onChange: (value: string) => void;
  /** Etiqueta secundaria (ej. marca) mostrada a la derecha de cada opción */
  getBadge?: (model: string) => string | undefined;
}

export function ModelCombobox({ id, models, value, disabled, placeholder, onChange, getBadge }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return models;
    return models.filter((m) => m.toLowerCase().includes(q));
  }, [models, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  function pick(model: string) {
    onChange(model);
    setQuery('');
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActiveIdx((i) => Math.min(i + 1, Math.max(0, filtered.length - 1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && open && !e.ctrlKey && !e.metaKey) {
      // Enter dentro del combobox = elegir coincidencia, no avanzar de campo
      e.preventDefault();
      e.stopPropagation();
      if (filtered.length > 0) pick(filtered[Math.min(activeIdx, filtered.length - 1)]);
      else setOpen(false);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  const showInput = open ? query : value;

  return (
    <div ref={wrapRef} className="relative">
      <div className="relative">
        <input
          id={id}
          className="rt-input pr-9"
          disabled={disabled}
          data-keynav="combobox"
          role="combobox"
          aria-expanded={open}
          autoComplete="off"
          placeholder={placeholder ?? 'Buscar modelo…'}
          value={showInput}
          onKeyDown={onKeyDown}
          onFocusCapture={() => {
            setOpen(true);
            setQuery('');
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            onChange(e.target.value);
          }}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-400">
          {open ? '▴' : '▾'}
        </span>
      </div>

      {open && !disabled && (
        <div className="absolute z-30 mt-1.5 max-h-64 w-full animate-fade-up overflow-y-auto rounded-xl border border-ink-200 bg-white p-1 shadow-elevated dark:border-surface-border dark:bg-surface-elevated">
          {filtered.length === 0 ? (
            <button
              type="button"
              className="block w-full rounded-lg px-3 py-2 text-left text-sm text-ink-500"
              onClick={() => setOpen(false)}
            >
              Usar “{query}” como modelo
            </button>
          ) : (
            filtered.map((m, idx) => (
              <button
                key={m}
                type="button"
                onMouseEnter={() => setActiveIdx(idx)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                  idx === activeIdx
                    ? 'bg-brand-50 font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-200'
                    : m === value
                      ? 'font-semibold text-brand-700 dark:text-brand-200'
                      : 'text-ink-700 hover:bg-ink-100 dark:text-ink-200 dark:hover:bg-surface-card'
                }`}
                onClick={() => pick(m)}
              >
                <span className="truncate">{m}</span>
                {getBadge?.(m) && (
                  <span className="shrink-0 rounded bg-ink-100 px-1.5 py-0.5 text-[10px] font-semibold text-ink-500 dark:bg-surface-card">
                    {getBadge(m)}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
