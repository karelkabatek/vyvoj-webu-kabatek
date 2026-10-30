import { createClient } from '@supabase/supabase-js';
import { createNebula } from '../nebula-cms-core/nebula';
import { compressImage } from '../nebula-cms-core/image';
import type { AuthAdapter, AuthUser, Collection, Entry, StorageAdapter } from '../nebula-cms-core/types';

export interface SupabaseOptions {
  url: string;
  anonKey: string;
  /** Tabulka s obsahem (výchozí nebula_entries). */
  table?: string;
  /** Storage bucket pro fotky (výchozí nebula-media). */
  bucket?: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const toEntry = (r: any): Entry => ({
  id: r.id,
  collection: r.collection,
  data: r.data ?? {},
  slug: r.slug ?? undefined,
  status: r.status,
  position: r.position ?? 0,
  updatedAt: r.updated_at,
});

/** Backend pro administraci: přihlášení, CRUD, nahrávání fotek, proxy na Edith a Taxee. */
export function createSupabaseBackend(o: SupabaseOptions) {
  const table = o.table ?? 'nebula_entries';
  const bucket = o.bucket ?? 'nebula-media';
  const client = createClient(o.url, o.anonKey, { auth: { persistSession: true, autoRefreshToken: true } });

  const storage: StorageAdapter = {
    async list(c) {
      const { data, error } = await client.from(table).select('*').eq('collection', c)
        .order('position', { ascending: true }).order('updated_at', { ascending: false });
      if (error) throw error;
      return (data ?? []).map(toEntry);
    },
    async get(c, id) {
      const { data, error } = await client.from(table).select('*').eq('collection', c).eq('id', id).maybeSingle();
      if (error) throw error;
      return data ? toEntry(data) : null;
    },
    async save(e) {
      const row = {
        id: e.id, collection: e.collection, data: e.data,
        slug: e.slug ?? null, status: e.status ?? 'draft', position: e.position ?? 0,
      };
      const { data, error } = await client.from(table).upsert(row).select().single();
      if (error) throw error;
      return toEntry(data);
    },
    async remove(c, id) {
      const { error } = await client.from(table).delete().eq('collection', c).eq('id', id);
      if (error) throw error;
    },
  };

  const toUser = async (u: { id: string; email?: string }): Promise<AuthUser> => {
    const { data } = await client.rpc('nebula_is_admin');
    return { id: u.id, email: u.email ?? '', isAdmin: data === true };
  };

  const auth: AuthAdapter = {
    async getUser() {
      const { data } = await client.auth.getSession();
      return data.session ? toUser(data.session.user) : null;
    },
    async signIn(email, password) {
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
    },
    async signOut() { await client.auth.signOut(); },
    onChange(cb) {
      const { data } = client.auth.onAuthStateChange((_ev, session) => {
        // Volání Supabase uvnitř callbacku by mohlo způsobit deadlock, proto odložit.
        setTimeout(async () => cb(session ? await toUser(session.user) : null), 0);
      });
      return () => data.subscription.unsubscribe();
    },
  };

  const upload = async (file: File): Promise<string> => {
    const f = await compressImage(file);
    const ext = (f.name.split('.').pop() || 'jpg').toLowerCase();
    const path = `${new Date().getFullYear()}/${crypto.randomUUID()}.${ext}`;
    const { error } = await client.storage.from(bucket).upload(path, f, { cacheControl: '31536000', contentType: f.type });
    if (error) throw error;
    return client.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  };

  const fn = (name: string) => ({
    endpoint: `${o.url}/functions/v1/${name}`,
    headers: async (): Promise<HeadersInit> => {
      const { data } = await client.auth.getSession();
      return { apikey: o.anonKey, Authorization: `Bearer ${data.session?.access_token ?? o.anonKey}` };
    },
  });

  return { client, storage, auth, upload, edith: fn('edith'), taxee: fn('taxee') };
}

/** Hotová instance Nebuly napojená na Supabase. */
export function createNebulaSupabase(o: SupabaseOptions & { collections: Collection[]; edith?: boolean; taxee?: boolean }) {
  const b = createSupabaseBackend(o);
  const nebula = createNebula({
    collections: o.collections,
    storage: b.storage,
    auth: b.auth,
    upload: b.upload,
    edith: o.edith ? b.edith : undefined,
    taxee: o.taxee ? b.taxee : undefined,
  });
  return Object.assign(nebula, { client: b.client });
}

/** Veřejné čtení publikovaného obsahu (anon klíč, RLS pustí jen status = published). */
export function createReader(o: Pick<SupabaseOptions, 'url' | 'anonKey' | 'table'>) {
  const table = o.table ?? 'nebula_entries';
  const c = createClient(o.url, o.anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const base = (collection: string) =>
    c.from(table).select('*').eq('collection', collection).eq('status', 'published');
  return {
    async list(collection: string, opts: { limit?: number } = {}): Promise<Entry[]> {
      let q = base(collection).order('position', { ascending: true }).order('updated_at', { ascending: false });
      if (opts.limit) q = q.limit(opts.limit);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []).map(toEntry);
    },
    async bySlug(collection: string, slug: string): Promise<Entry | null> {
      const { data, error } = await base(collection).eq('slug', slug).maybeSingle();
      if (error) throw error;
      return data ? toEntry(data) : null;
    },
  };
}
