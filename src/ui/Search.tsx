import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { searchBodies } from './bodySearch';

interface SearchProps {
  onSelect: (id: string) => void;
  className?: string;
}

/**
 * Suchfeld mit Vorschlagsliste (ARIA-Combobox). Pfeiltasten wählen, Enter fliegt hin,
 * Escape leert das Feld. „/“ springt von überall ins Feld.
 */
export function Search({ onSelect, className = '' }: SearchProps) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const results = useMemo(() => searchBodies(query), [query]);
  const expanded = open && query.trim() !== '';

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      event.preventDefault();
      input.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const choose = (id: string) => {
    onSelect(id);
    setQuery('');
    setOpen(false);
    // Auf dem Handy schließt das die Tastatur, und Escape wirkt wieder auf die Szene
    input.current?.blur();
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (results.length === 0) return;
      setOpen(true);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((a) => (a + step + results.length) % results.length);
    } else if (event.key === 'Enter') {
      const hit = results[active] ?? results[0];
      if (hit) choose(hit.id);
    } else if (event.key === 'Escape') {
      // Nicht bis zur App durchreichen, die sonst die Auswahl aufhebt
      event.stopPropagation();
      if (query) setQuery('');
      else input.current?.blur();
    }
  };

  const optionId = (k: number) => `${listId}-${k}`;

  return (
    <search className={`relative block ${className}`}>
      <label className="sr-only" htmlFor={`${listId}-input`}>
        Himmelskörper suchen
      </label>
      <input
        ref={input}
        id={`${listId}-input`}
        type="search"
        role="combobox"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={expanded && results[active] ? optionId(active) : undefined}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="go"
        placeholder="Suchen …"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        className="w-full rounded-xl border border-white/10 bg-black/50 px-3 py-1.5 text-sm text-white placeholder-gray-500 backdrop-blur-md focus:border-blue-400/60 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border border-white/15 px-1.5 text-[10px] text-gray-500 md:block"
      >
        /
      </span>
      {expanded && (
        <div className="absolute top-full left-0 z-30 mt-1 w-full min-w-56 overflow-hidden rounded-xl border border-white/10 bg-black/85 backdrop-blur-xl">
          {/* Der Fokus bleibt im Feld; die Liste folgt per aria-activedescendant. */}
          <div id={listId} role="listbox" aria-label="Treffer" tabIndex={-1}>
            {results.map((hit, k) => (
              // biome-ignore lint/a11y/useKeyWithClickEvents: Tastatur läuft über das Eingabefeld
              <div
                key={hit.id}
                id={optionId(k)}
                role="option"
                tabIndex={-1}
                aria-selected={k === active}
                // Vor dem Blur des Felds auswählen
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(hit.id)}
                onMouseEnter={() => setActive(k)}
                className={`flex cursor-pointer items-center gap-2 px-3 py-1.5 text-sm ${
                  k === active ? 'bg-white/15 text-white' : 'text-gray-300'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: hit.color }}
                  aria-hidden="true"
                />
                {hit.name}
                <span className="ml-auto text-[11px] text-gray-500">{hit.hint}</span>
              </div>
            ))}
          </div>
          {results.length === 0 && (
            <p className="px-3 py-2 text-sm text-gray-400" role="status">
              Nichts gefunden
            </p>
          )}
        </div>
      )}
    </search>
  );
}
