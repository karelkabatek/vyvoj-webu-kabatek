import Link from 'next/link'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey =
  process.env.SUPABASE_PUBLISHABLE_KEY ??
  process.env.SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

async function getPublishedContent() {
  if (!supabaseUrl || !supabaseKey) {
    return { entries: [], error: 'Supabase environment variables are missing.' }
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error } = await supabase
    .from('cms_content')
    .select('id, slug, title, body, status, updated_at')
    .eq('status', 'published')
    .order('updated_at', { ascending: false })

  return { entries: data ?? [], error: error?.message ?? null }
}

export default async function NebulaPage() {
  const { entries, error } = await getPublishedContent()
  const isConfigured = Boolean(supabaseUrl && supabaseKey)
  const isConnected = isConfigured && !error

  return (
    <main className="nebula-shell">
      <section className="nebula-card" aria-labelledby="nebula-title">
        <p className="nebula-kicker">Nebula CMS</p>
        <h1 id="nebula-title">Obsahový backend pro Kabátek</h1>
        <p>
          Publikovaný obsah se načítá přímo z tabulky <strong>cms_content</strong> v Supabase.
        </p>
        <div className={`nebula-status${isConnected ? '' : ' nebula-status-error'}`} role="status">
          <span aria-hidden="true" />
          {isConnected
            ? `Supabase připojeno · ${entries.length} publikovaných položek`
            : isConfigured
              ? `Supabase vrací chybu: ${error}`
              : 'Supabase není nakonfigurováno'}
        </div>
        {entries.length > 0 && (
          <div className="nebula-content-list">
            {entries.map((entry) => (
              <article key={entry.id} className="nebula-content-item">
                <h2>{entry.title}</h2>
                <p>{entry.body}</p>
                <small>/{entry.slug}</small>
              </article>
            ))}
          </div>
        )}
        {isConnected && entries.length === 0 && (
          <p className="nebula-empty">Připojení funguje, ale zatím není publikovaný žádný obsah.</p>
        )}
        <Link className="nebula-link" href="/">Zpět na web</Link>
      </section>
    </main>
  )
}
