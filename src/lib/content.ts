// Veřejné čtení obsahu pro Astro stránky (build-time nebo SSR). RLS pustí jen publikované.
import { supabase, SITE_ID } from './supabase';

export async function getServices() {
  const { data } = await supabase.from('services').select('*')
    .eq('site_id', SITE_ID).order('position');
  return data ?? [];
}

export async function getPage(slug: string) {
  const { data: page } = await supabase.from('pages').select('*')
    .eq('site_id', SITE_ID).eq('slug', slug).maybeSingle();
  if (!page) return null;
  const { data: sections } = await supabase.from('sections').select('*')
    .eq('page_id', page.id).order('position');
  return { page, sections: sections ?? [] };
}

export async function getPosts() {
  const { data } = await supabase.from('posts').select('*')
    .eq('site_id', SITE_ID).order('publish_at', { ascending: false });
  return data ?? [];
}

export async function getTheme() {
  const { data } = await supabase.from('sites').select('theme,settings').eq('id', SITE_ID).maybeSingle();
  return data;
}

export function mediaUrl(path?: string | null) {
  return path ? supabase.storage.from('media').getPublicUrl(path).data.publicUrl : '';
}
