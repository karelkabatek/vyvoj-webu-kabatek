// POST /api/lead – formulář/kalkulačka ➜ tabulka leads. RLS dovolí anon pouze INSERT.
import type { APIRoute } from 'astro';
import { supabase, SITE_ID } from '../../lib/supabase';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const b = await request.json();
  if (b.website) return new Response(null, { status: 204 });           // honeypot proti botům
  if (!b.name || !(b.email || b.phone)) return new Response('Chybí jméno a kontakt', { status: 400 });
  const { error } = await supabase.from('leads').insert({
    site_id: SITE_ID, name: String(b.name).slice(0, 120), email: b.email, phone: b.phone,
    message: String(b.message ?? '').slice(0, 2000), source: b.source ?? 'form', payload: b.payload ?? {},
  });
  return error ? new Response(error.message, { status: 500 }) : new Response('ok');
};
