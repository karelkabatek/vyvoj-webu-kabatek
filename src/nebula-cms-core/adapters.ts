import type { Entry, StorageAdapter } from './types';

const PREFIX = 'nebula:';

/** Výchozí adaptér: localStorage v prohlížeči, paměť na serveru. Vhodný pro vývoj a prototypy. */
export function localStorageAdapter(): StorageAdapter {
  const hasLS = typeof localStorage !== 'undefined';
  const mem = new Map<string, Entry[]>();
  const read = (c: string): Entry[] =>
    hasLS ? JSON.parse(localStorage.getItem(PREFIX + c) ?? '[]') : mem.get(c) ?? [];
  const write = (c: string, v: Entry[]) => {
    if (hasLS) localStorage.setItem(PREFIX + c, JSON.stringify(v));
    else mem.set(c, v);
  };
  return {
    async list(c) { return read(c); },
    async get(c, id) { return read(c).find((e) => e.id === id) ?? null; },
    async save(e) {
      const saved = { ...e, updatedAt: new Date().toISOString() };
      write(e.collection, [saved, ...read(e.collection).filter((x) => x.id !== e.id)]);
      return saved;
    },
    async remove(c, id) { write(c, read(c).filter((e) => e.id !== id)); },
  };
}

/** REST adaptér: GET/PUT/DELETE {baseUrl}/{collection}[/{id}]. Funguje i v Astro SSR. */
export function restAdapter(baseUrl: string, headers: () => HeadersInit = () => ({})): StorageAdapter {
  const req = async (path: string, init: RequestInit = {}) => {
    const r = await fetch(baseUrl + path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...headers(), ...(init.headers ?? {}) },
    });
    if (!r.ok) throw new Error(`Nebula REST ${r.status}`);
    return r.status === 204 ? null : r.json();
  };
  return {
    list: (c) => req(`/${c}`),
    get: (c, id) => req(`/${c}/${id}`).catch(() => null),
    save: (e) => req(`/${e.collection}/${e.id}`, { method: 'PUT', body: JSON.stringify(e) }),
    remove: async (c, id) => { await req(`/${c}/${id}`, { method: 'DELETE' }); },
  };
}
