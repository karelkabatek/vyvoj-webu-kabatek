import { localStorageAdapter } from './adapters';
import { createEdith } from '../nebula-cms-integrations/edith';
import { createTaxee } from '../nebula-cms-integrations/taxee';
import type { NebulaConfig, NebulaEvent, StorageAdapter } from './types';

type Handler = (payload: unknown) => void;

export function createNebula(config: NebulaConfig) {
  const storage: StorageAdapter = config.storage ?? localStorageAdapter();
  const edith = createEdith(config.edith);
  const taxee = createTaxee(config.taxee);
  const handlers = new Map<NebulaEvent, Set<Handler>>();

  return {
    config, storage, edith, taxee, auth: config.auth,
    /** Odběr událostí – háček pro budoucí automatizace (např. faktura po uložení objednávky). */
    on(ev: NebulaEvent, fn: Handler) {
      (handlers.get(ev) ?? handlers.set(ev, new Set()).get(ev)!).add(fn);
      return () => handlers.get(ev)?.delete(fn);
    },
    emit(ev: NebulaEvent, payload?: unknown) {
      handlers.get(ev)?.forEach((fn) => fn(payload));
    },
    /** Čtení obsahu pro vykreslení webu (funguje v Astro frontmatteru s restAdapter). */
    getEntries: (collection: string) => storage.list(collection),
    getEntry: (collection: string, id: string) => storage.get(collection, id),
  };
}
export type Nebula = ReturnType<typeof createNebula>;
export const defineNebula = (c: NebulaConfig) => c;
