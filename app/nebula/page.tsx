import Link from 'next/link'

export default function NebulaPage() {
  return (
    <main className="nebula-shell">
      <section className="nebula-card" aria-labelledby="nebula-title">
        <p className="nebula-kicker">Nebula CMS</p>
        <h1 id="nebula-title">Obsahový backend pro Kabátek</h1>
        <p>
          Administrace je připravená jako samostatný Nebula CMS balíček v projektu.
          Pro ostré ukládání obsahu je potřeba připojit Supabase podle dodané migrace.
        </p>
        <div className="nebula-status" role="status">
          <span aria-hidden="true" /> Režim bez připojené databáze
        </div>
        <Link className="nebula-link" href="/">Zpět na web</Link>
      </section>
    </main>
  )
}
