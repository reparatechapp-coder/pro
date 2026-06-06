import { useCallback, useEffect, useRef, useState } from 'react';

interface GlobalSearchProps {
  onQuery?: (q: string) => void;
}

export function GlobalSearch({ onQuery }: GlobalSearchProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const modalInputRef = useRef<HTMLInputElement>(null);

  const openPalette = useCallback(() => {
    setOpen(true);
    requestAnimationFrame(() => modalInputRef.current?.focus());
  }, []);

  const closePalette = useCallback(() => {
    setOpen(false);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openPalette();
      }
      if (e.key === 'Escape') closePalette();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openPalette, closePalette]);

  const submit = (value: string) => {
    const q = value.trim();
    if (q) onQuery?.(q);
  };

  return (
    <>
      <div className="cc-search">
        <button
          type="button"
          className="cc-search-trigger"
          onClick={openPalette}
          aria-label="Buscar en ReparaTech PRO"
        >
          <svg className="cc-search-trigger__ico" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <circle cx="9" cy="9" r="5.25" stroke="currentColor" strokeWidth="1.5" />
            <path d="M13.5 13.5 17 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span className="cc-search-trigger__ph">Buscar cliente, orden, IMEI o teléfono…</span>
          <kbd className="cc-search-kbd" aria-hidden="true">
            <span className="cc-search-kbd__sym">⌘</span>K
          </kbd>
        </button>
        <input
          ref={inputRef}
          type="search"
          className="cc-search-input sr-only"
          placeholder="Buscar cliente, orden, IMEI o teléfono…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit(query);
          }}
          aria-hidden="true"
          tabIndex={-1}
        />
      </div>

      {open && (
        <div
          className="cc-search-overlay"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) closePalette();
          }}
        >
          <div className="cc-search-modal" role="dialog" aria-label="Búsqueda global">
            <div className="cc-search-modal__head">
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <circle cx="9" cy="9" r="5.25" stroke="currentColor" strokeWidth="1.5" />
                <path d="M13.5 13.5 17 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <input
                ref={modalInputRef}
                type="search"
                className="cc-search-modal__input"
                placeholder="Buscar cliente, orden, IMEI o teléfono…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    submit(query);
                    closePalette();
                  }
                }}
                autoComplete="off"
                spellCheck={false}
              />
              <kbd className="cc-search-kbd cc-search-kbd--modal">ESC</kbd>
            </div>
            <div className="cc-search-modal__hint">
              <span>Clientes</span>
              <span>Órdenes</span>
              <span>IMEI</span>
              <span>Teléfono</span>
              <span>Documento</span>
              <span>Activos</span>
            </div>
            <p className="cc-search-modal__empty">
              Escribe para buscar en todo el taller. La indexación completa llegará en la siguiente fase.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
