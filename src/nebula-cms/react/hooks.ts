import { useEffect, useState } from 'react';
import type { Entry } from '../core/types';

/** Načtení publikovaného obsahu v Reactu (např. ostrov na Astro stránce). */
export function useEntries(reader: { list(collection: string): Promise<Entry[]> }, collection: string) {
  const [state, setState] = useState<{ entries: Entry[]; loading: boolean; error?: string }>({ entries: [], loading: true });
  useEffect(() => {
    let on = true;
    reader.list(collection)
      .then((entries) => on && setState({ entries, loading: false }))
      .catch((e) => on && setState({ entries: [], loading: false, error: String(e?.message ?? e) }));
    return () => { on = false; };
  }, [reader, collection]);
  return state;
}
