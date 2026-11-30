import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { useNebula } from './NebulaProvider';
import { css } from './styles';
import { toDataUrl } from '../nebula-cms-core/image';
import { slugify } from '../nebula-cms-core/utils';
import { RichTextField } from './RichTextField';
import type { AuthUser, Entry, Field } from '../nebula-cms-core/types';

const errText = (e: unknown) =>
  e instanceof Error ? e.message : (e as { message?: string })?.message ?? String(e);
const nice = (m: string) => (/duplicate key|unique/i.test(m) ? 'Tento slug už existuje, zvolte jiný.' : m);
const title = (e: Entry, key?: string) =>
  String((key && e.data[key]) || Object.values(e.data).find((v) => typeof v === 'string' && v && !String(v).startsWith('data:')) || e.id);

/* ---------- Pole pro fotku ---------- */
function ImageField({ value, onChange, onError }: { value: string; onChange: (v: string) => void; onError: (m: string) => void }) {
  const n = useNebula();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try { onChange(n.config.upload ? await n.config.upload(file) : await toDataUrl(file)); }
    catch (e) { onError(errText(e)); }
    finally { setBusy(false); if (ref.current) ref.current.value = ''; }
  };
  return (
    <div className="nb-img">
      {value && <img src={value} alt="Náhled fotky" />}
      <div className="nb-row">
        <button type="button" className="nb-btn o" disabled={busy} onClick={() => ref.current?.click()}>
          {busy ? 'Nahrávám…' : value ? 'Změnit fotku' : 'Nahrát fotku'}
        </button>
        {value && <button type="button" className="nb-btn o" onClick={() => onChange('')}>Odebrat</button>}
        <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
      </div>
    </div>
  );
}

/* ---------- Přihlášení ---------- */
function Login() {
  const n = useNebula();
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await n.auth!.signIn(email, pass); }
    catch (x) { setErr('Přihlášení se nezdařilo: ' + errText(x)); }
    finally { setBusy(false); }
  };
  return (
    <form className="nb-login" onSubmit={submit}>
      <span className="nb-logo" style={{ fontSize: '2rem' }}>Nebul<i>a</i></span>
      <div className="nb-f"><label htmlFor="nb-e">E-mail</label>
        <input id="nb-e" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
      <div className="nb-f"><label htmlFor="nb-p">Heslo</label>
        <input id="nb-p" type="password" autoComplete="current-password" required value={pass} onChange={(e) => setPass(e.target.value)} /></div>
      {err && <div className="nb-err" role="alert">{err}</div>}
      <button className="nb-btn" disabled={busy}>{busy ? 'Přihlašuji…' : 'Přihlásit se'}</button>
    </form>
  );
}

function AnalyticsPanel() {
  const n = useNebula();
  const [range, setRange] = useState<'day' | 'week' | 'month' | 'year'>('week');
  const [events, setEvents] = useState<Array<{ occurred_at: string; visitor_id: string; referrer: string | null; path: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const labels = { day: 'Dnes', week: '7 dní', month: '30 dní', year: '12 měsíců' };
  const load = useCallback(async () => {
    const client = (n as typeof n & { client?: SupabaseClient }).client;
    setLoading(true);
    setError('');
    if (!client) {
      setEvents([]);
      setError('Databázové připojení není dostupné.');
      setLoading(false);
      return;
    }
    const now = new Date();
    const since = new Date(now);
    if (range === 'day') since.setHours(0, 0, 0, 0);
    if (range === 'week') since.setDate(since.getDate() - 6);
    if (range === 'month') since.setDate(since.getDate() - 29);
    if (range === 'year') since.setMonth(since.getMonth() - 11, 1);
    try {
      const { data, error: queryError } = await client.from('site_analytics_events')
        .select('occurred_at,visitor_id,referrer,path')
        .gte('occurred_at', since.toISOString())
        .order('occurred_at', { ascending: true })
        .limit(10000);
      if (queryError) throw queryError;
      setEvents(data ?? []);
    } catch (cause) {
      setEvents([]);
      setError(errText(cause));
    } finally {
      setLoading(false);
    }
  }, [n, range]);
  useEffect(() => { void load(); }, [load]);

  const unique = new Set(events.map((event) => event.visitor_id)).size;
  const sourceCounts = events.reduce<Record<string, number>>((counts, event) => {
    let source = 'Přímý vstup';
    try { if (event.referrer) source = new URL(event.referrer).hostname; } catch { source = 'Ostatní'; }
    counts[source] = (counts[source] ?? 0) + 1;
    return counts;
  }, {});
  const sources = Object.entries(sourceCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const pageCounts = Object.entries(events.reduce<Record<string, number>>((counts, event) => {
    counts[event.path] = (counts[event.path] ?? 0) + 1;
    return counts;
  }, {})).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const bucketCount = range === 'day' ? 12 : range === 'year' ? 12 : range === 'month' ? 30 : 7;
  const chartData = Array.from({ length: bucketCount }, (_, index) => {
    const start = new Date();
    if (range === 'day') {
      start.setHours(index * 2, 0, 0, 0);
      const end = new Date(start);
      end.setHours(end.getHours() + 2);
      return { label: `${String(index * 2).padStart(2, '0')}:00`, count: events.filter((event) => new Date(event.occurred_at) >= start && new Date(event.occurred_at) < end).length };
    }
    if (range === 'year') {
      start.setMonth(start.getMonth() - (11 - index), 1);
      const end = new Date(start);
      end.setMonth(end.getMonth() + 1);
      return { label: start.toLocaleDateString('cs-CZ', { month: 'short' }), count: events.filter((event) => new Date(event.occurred_at) >= start && new Date(event.occurred_at) < end).length };
    }
    const daysBack = (range === 'month' ? 29 : 6) - index;
    start.setDate(start.getDate() - daysBack);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return { label: range === 'month' ? String(start.getDate()) : start.toLocaleDateString('cs-CZ', { weekday: 'short' }), count: events.filter((event) => new Date(event.occurred_at) >= start && new Date(event.occurred_at) < end).length };
  });
  const maxCount = Math.max(1, ...chartData.map((point) => point.count));
  const metrics = [
    { label: 'Zobrazení stránek', value: events.length.toLocaleString('cs-CZ'), note: labels[range], tone: 'orange', mark: '↗' },
    { label: 'Unikátní návštěvníci', value: unique.toLocaleString('cs-CZ'), note: 'za vybrané období', tone: 'green', mark: '◎' },
    { label: 'Nejnavštěvovanější', value: pageCounts[0]?.[0] ?? '—', note: pageCounts[0] ? `${pageCounts[0][1]} zobrazení` : 'zatím bez dat', tone: 'blue', mark: '⌂' },
    { label: 'Hlavní zdroj', value: sources[0]?.[0] ?? '—', note: sources[0] ? `${sources[0][1]} návštěv` : 'zatím bez dat', tone: 'violet', mark: '◉' },
  ];

  return (
    <section className="nb-dashboard" aria-labelledby="analytics-title">
      <header className="nb-dashboard-head">
        <div><span className="nb-kicker">Přehled webu</span><h1 id="analytics-title">Analytika</h1><p>Co se právě děje na vašem webu.</p></div>
        <div className="nb-dashboard-controls">
          <div className="nb-range" role="group" aria-label="Období analytiky">
            {(Object.keys(labels) as Array<keyof typeof labels>).map((key) => <button type="button" key={key} className={'nb-btn o nb-sm' + (range === key ? ' active' : '')} aria-pressed={range === key} onClick={() => setRange(key)}>{labels[key]}</button>)}
          </div>
          <button className="nb-btn o nb-sm nb-refresh" type="button" onClick={() => void load()} disabled={loading}>↻ <span>{loading ? 'Načítám…' : 'Obnovit'}</span></button>
        </div>
      </header>
      {error && <div className="nb-analytics-error" role="alert">Analytická data se nepodařilo načíst: {error}</div>}
      <div className="nb-metric-grid">
        {metrics.map((metric) => <article className="nb-metric" key={metric.label}><span className={`nb-metric-icon ${metric.tone}`} aria-hidden="true">{metric.mark}</span><div className="nb-metric-copy"><span>{metric.label}</span><strong title={metric.value}>{loading ? '…' : metric.value}</strong><small>{metric.note}</small></div></article>)}
      </div>
      <div className="nb-analytics-grid">
        <section className="nb-analytics-card nb-chart-card" aria-labelledby="traffic-chart-title">
          <div className="nb-card-heading"><div><h2 id="traffic-chart-title">Návštěvnost</h2><p>{events.length.toLocaleString('cs-CZ')} zobrazení v období</p></div><span className="nb-chart-key"><i /> Zobrazení</span></div>
          {loading ? <div className="nb-empty-chart">Načítám data…</div> : <div className="nb-chart" role="img" aria-label={`Návštěvnost: ${events.length} zobrazení stránek za ${labels[range].toLowerCase()}`}>
            <div className="nb-chart-y"><span>{maxCount}</span><span>{Math.round(maxCount / 2)}</span><span>0</span></div>
            <div className="nb-chart-bars">{chartData.map((point, index) => <div className="nb-chart-column" key={`${point.label}-${index}`}><div className="nb-chart-track"><span className="nb-chart-bar" style={{ height: `${point.count ? Math.max(6, point.count / maxCount * 100) : 2}%` }} title={`${point.count} zobrazení`} /></div><small>{point.label}</small></div>)}</div>
          </div>}
        </section>
        <section className="nb-analytics-card" aria-labelledby="sources-title"><div className="nb-card-heading"><div><h2 id="sources-title">Zdroje návštěv</h2><p>Odkud lidé přicházejí</p></div><span className="nb-card-mark" aria-hidden="true">↗</span></div>
          {loading ? <div className="nb-empty-list">Načítám data…</div> : sources.length ? <div className="nb-source-list">{sources.map(([source, count]) => <div className="nb-source-row" key={source}><span className="nb-source-dot" aria-hidden="true" /><span className="nb-source-name">{source}</span><strong>{count.toLocaleString('cs-CZ')}</strong></div>)}</div> : <div className="nb-empty-list">Zatím tu nejsou žádné návštěvy</div>}
        </section>
      </div>
      <div className="nb-analytics-grid nb-bottom-grid">
        <section className="nb-analytics-card nb-pages-card" aria-labelledby="pages-title"><div className="nb-card-heading"><div><h2 id="pages-title">Nejnavštěvovanější stránky</h2><p>Počet zobrazení podle cesty</p></div></div>
          {loading ? <div className="nb-empty-list">Načítám data…</div> : pageCounts.length ? <div className="nb-page-table"><div className="nb-page-row nb-page-head"><span>Stránka</span><span>Zobrazení</span></div>{pageCounts.map(([path, count]) => <div className="nb-page-row" key={path}><span><i aria-hidden="true">⌂</i>{path}</span><strong>{count.toLocaleString('cs-CZ')}</strong></div>)}</div> : <div className="nb-empty-list">Zatím tu nejsou žádné návštěvy</div>}
        </section>
        <section className="nb-analytics-card nb-live-card"><div className="nb-card-heading"><div><h2>Živý přehled</h2><p>Aktivita ve zvoleném období</p></div><span className="nb-live-indicator"><i /> Přehled</span></div><strong className="nb-live-total">{loading ? '…' : unique.toLocaleString('cs-CZ')}</strong><span className="nb-live-label">unikátních návštěvníků</span><div className="nb-live-foot"><span>Zobrazení stránek</span><strong>{loading ? '…' : events.length.toLocaleString('cs-CZ')}</strong></div></section>
      </div>
    </section>
  );
}

/* ---------- Pracovní plocha ---------- */
function collectionIcon(name: string) {
  const key = name.toLowerCase();
  if (key.includes('site')) return '⌂';
  if (key.includes('navigation')) return '☰';
  if (key.includes('work')) return '✦';
  if (key.includes('application')) return '▣';
  if (key.includes('pricing')) return '◇';
  if (key.includes('review')) return '♡';
  if (key.includes('blog')) return '✎';
  if (key.includes('info')) return '◈';
  return '•';
}

function Workspace({ user }: { user: AuthUser | null }) {
  const n = useNebula();
  const cols = n.config.collections;
  const [col, setCol] = useState(cols[0]?.name ?? '');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [draft, setDraft] = useState<Entry | null>(null);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [navOpen, setNavOpen] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  useEffect(() => {
    if (!mobileNavOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileNavOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [mobileNavOpen]);
  const collection = cols.find((c) => c.name === col);
  const first = collection?.fields[0]?.name;
  const sectionCopy: Record<string, { title: string; accent: string; lead: string }> = {
    site: { title: 'Základ webu', accent: 'na jednom místě', lead: 'Spravujte značku, úvodní sdělení, hlavní obrázek a výzvy k akci pro celou homepage.' },
    'info-bar': { title: 'Horní lišta', accent: 'vždy aktuální', lead: 'Upravujte oznámení o kapacitě, doplňující sdělení a odkaz, který návštěvníci uvidí jako první.' },
    navigation: { title: 'Navigace', accent: 'bez hledání', lead: 'Řaďte odkazy v menu, měňte jejich cíle a rozhodujte, které položky se na webu zobrazí.' },
    work: { title: 'Případové studie', accent: 've dvou náhledech', lead: 'Přidávejte projekty s grafikou pro počítač i telefon, popisem, technologiemi a referencí klienta.' },
    applications: { title: 'Aplikace', accent: 'které rostou s vámi', lead: 'Spravujte vlastní produkty, jejich obrazové náhledy, benefity, popisy a odkazy na detail.' },
    pricing: { title: 'Ceník', accent: 'jasně a férově', lead: 'Měňte balíčky, ceny, benefity, štítky doporučení i viditelnost bez zásahu do kódu.' },
    reviews: { title: 'Reference', accent: 'které budují důvěru', lead: 'Upravujte příběhy klientů, jména, firmy a odkazy na případové studie.' },
    contacts: { title: 'Kontakty', accent: 'na dosah', lead: 'Mějte e-mail, telefon, sociální sítě a další kontaktní údaje přehledně na jednom místě.' },
    blog: { title: 'Blog a aktuality', accent: 'vaše příběhy', lead: 'Pište články s plnohodnotným formátováním, fotografiemi a odkazy. Koncepty zůstávají neveřejné, publikované články se ihned zobrazí na webu.' },
  };
  const copy = sectionCopy[col] ?? { title: collection?.label ?? 'Obsah webu', accent: 'pod kontrolou', lead: 'Upravujte obsah této sekce bezpečně na jednom místě. Změny se ukládají do Supabase.' };

  const load = useCallback(async () => {
    if (!col) return;
    setLoading(true);
    try { setEntries(await n.storage.list(col)); } catch (e) { setMsg(errText(e)); }
    setLoading(false);
  }, [col, n]);
  useEffect(() => { setDraft(null); setMsg(''); load(); }, [load]);

  const photoOf = (e: Entry) => {
    const f = collection?.fields.find((x) => x.type === 'image');
    return f ? String(e.data[f.name] ?? '') : '';
  };
  const set = (name: string, v: unknown) => setDraft((d) => d && { ...d, data: { ...d.data, [name]: v } });

  const startNew = () =>
    setDraft({
      id: crypto.randomUUID(), collection: col,
      data: Object.fromEntries(collection?.fields.filter((field) => field.type === 'date').map((field) => [field.name, new Date().toISOString().slice(0, 10)]) ?? []),
      status: 'draft', updatedAt: '',
      position: entries.length ? Math.min(...entries.map((e) => e.position ?? 0)) - 1 : 0,
    });

  const save = async (e?: Entry) => {
    const target = e ?? draft;
    if (!target || !collection) return;
    const missing = collection.fields.find((f) => {
      if (!f.required) return false;
      const value = String(target.data[f.name] ?? '');
      const normalized = f.type === 'richtext' ? value.replace(/<[^>]*>/g, ' ').replace(/&nbsp;|&#160;/gi, ' ').trim() : value.trim();
      return !normalized;
    });
    if (missing) return setMsg(`Vyplňte pole „${missing.label ?? missing.name}“.`);
    const firstField = collection.fields[0];
    const auto = firstField && (firstField.type === 'text') ? slugify(String(target.data[firstField.name] ?? '')) : '';
    try {
      const saved = await n.storage.save({ ...target, slug: target.slug?.trim() || auto || undefined });
      n.emit('entry:saved', saved);
      setDraft(null); setMsg('Uloženo'); load();
    } catch (x) { setMsg(nice(errText(x))); }
  };

  const remove = async (e: Entry) => {
    if (!confirm(`Opravdu smazat „${title(e, first)}“?`)) return;
    try { await n.storage.remove(e.collection, e.id); n.emit('entry:removed', e); load(); }
    catch (x) { setMsg(errText(x)); }
  };

  const move = async (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= entries.length) return;
    const arr = [...entries];
    [arr[i], arr[j]] = [arr[j], arr[i]];
    try { await Promise.all(arr.map((e, k) => (e.position === k ? null : n.storage.save({ ...e, position: k })))); }
    catch (x) { setMsg(errText(x)); }
    load();
  };

  const ai = async (f: Field) => {
    if (!draft) return;
    setMsg('Edith pracuje…');
    try {
      const out = await n.edith.improve(String(draft.data[f.name] ?? ''), undefined, { collection: col, field: f.name });
      set(f.name, out); n.emit('ai:applied', { field: f.name }); setMsg('Edith upravila text');
    } catch (x) { setMsg(errText(x)); }
  };

  const invoice = async (e: Entry) => {
    try {
      const res = await n.taxee.createInvoice({ ...collection!.toInvoice!(e.data), entryId: e.id });
      n.emit('invoice:created', res); setMsg(`Faktura ${res.number ?? res.id} vytvořena`);
    } catch (x) { setMsg(errText(x)); }
  };

  const shown = entries;

  return (
    <>
      <aside id="nb-sidebar" className={'nb-sidebar' + (navOpen ? '' : ' is-collapsed') + (mobileNavOpen ? ' mobile-open' : '')} aria-label="CMS navigace">
        <div className="nb-sidebar-head"><span className="nb-logo">Nebul<i>a</i></span><button className="nb-collapse" type="button" onClick={() => setNavOpen((open) => !open)} aria-label={navOpen ? 'Sbalit menu' : 'Rozbalit menu'} aria-expanded={navOpen}>{navOpen ? '‹' : '›'}</button></div>
        <nav className="nb-tabs" aria-label="Stránky CMS">
          {cols.map((c) => <button key={c.name} className="nb-tab" aria-current={c.name === col ? 'page' : undefined} onClick={() => { setCol(c.name); setMobileNavOpen(false); }} title={c.label ?? c.name}><span className="nb-tab-icon" aria-hidden="true">{collectionIcon(c.name)}</span><span className="nb-tab-label">{c.label ?? c.name}</span></button>)}
        </nav>
        <div className="nb-sidebar-actions">{n.auth && <button className="nb-btn o nb-sm" onClick={() => n.auth!.signOut()} title={user?.email}><span className="nb-tab-icon" aria-hidden="true">↪</span><span className="nb-tab-label">Odhlásit</span></button>}</div>
      </aside>
      <button type="button" className={'nb-scrim' + (mobileNavOpen ? ' is-visible' : '')} aria-label="Zavřít navigaci" onClick={() => setMobileNavOpen(false)} />
      <main className="nb-main">
        <header className="nb-topbar">
          <button type="button" className="nb-menu-trigger" aria-label="Otevřít menu" aria-controls="nb-sidebar" aria-expanded={mobileNavOpen} onClick={() => setMobileNavOpen(true)}>☰</button>
          <span className="nb-topbar-brand">Nebul<i>a</i></span>
          <div className="nb-topbar-spacer" />
          <a className="nb-btn o nb-sm nb-web-link" href="/" target="_blank" rel="noreferrer"><span aria-hidden="true">↗</span><span>Ukázka webu</span></a>
          {col !== 'site' && !draft && <button type="button" className="nb-btn nb-sm nb-new-entry" onClick={startNew}>+ <span className="nb-new-entry-label">Nový záznam</span></button>}
          {n.auth && <span className="nb-avatar" title={user?.email ?? 'Správce'} aria-label={'Přihlášený správce' + (user?.email ? `: ${user.email}` : '')}>{user?.email?.slice(0, 2).toUpperCase() ?? 'KB'}</span>}
        </header>
        {col !== 'site' && <><div className="nb-stat"><span className="nb-chip">Edith připravena</span><span className="nb-chip">Taxee připraveno</span></div><h1 className="nb-heading">{copy.title}<br /><span>{copy.accent}</span></h1></>}

        {msg && <div className="nb-msg" role="status">{msg}</div>}

        {col === 'site' ? <AnalyticsPanel /> : !draft && collection && (
          <>
            <div className="nb-row">
              <button className="nb-btn" onClick={startNew}>Nový záznam</button>
        
            </div>
            {loading && !entries.length && <div className="nb-msg">Načítám…</div>}
            {!loading && !shown.length && <div className="nb-card">Zatím tu nic není.</div>}
            {shown.map((e, i) => (
              <div className="nb-card" key={e.id}>
                <span className="nb-row" style={{ alignItems: 'center', flexWrap: 'nowrap' }}>
                  {photoOf(e) && <img className="nb-thumb" src={photoOf(e)} alt="" />}
                  <span>
                    {title(e, first)}
                    <span className={'nb-tag' + (e.status === 'published' ? ' on' : '')}>{e.status === 'published' ? 'Publikováno' : 'Koncept'}</span>
                  </span>
                </span>
                <span className="nb-row">
                  <button className="nb-btn o nb-sm" aria-label="Posunout nahoru" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                  <button className="nb-btn o nb-sm" aria-label="Posunout dolů" disabled={i === entries.length - 1} onClick={() => move(i, 1)}>↓</button>
                  <button className="nb-btn o nb-sm" onClick={() => save({ ...e, status: e.status === 'published' ? 'draft' : 'published' })}>
                    {e.status === 'published' ? 'Skrýt' : 'Publikovat'}
                  </button>
                  <button className="nb-btn o nb-sm" onClick={() => setDraft(e)}>Upravit</button>
                  {collection.toInvoice && n.taxee.enabled && <button className="nb-btn o nb-sm" onClick={() => invoice(e)}>Faktura</button>}
                  <button className="nb-btn o nb-sm" onClick={() => remove(e)}>Smazat</button>
                </span>
          </div>
            ))}
          </>
        )}

        {draft && collection && col !== 'site' && (
          <div className="nb-card nb-form">
            {collection.fields.map((f) => {
              const v = draft.data[f.name];
              const text = f.type === 'text' || f.type === 'textarea';
              return (
                <div className="nb-f" key={f.name}>
                  <label htmlFor={'nb-f-' + f.name}>
                    {f.label ?? f.name}{f.required && ' *'}
                    {text && f.ai !== false && n.edith.enabled && <button type="button" className="nb-btn ai" onClick={() => ai(f)}>Edith</button>}
                  </label>
                  {f.type === 'textarea' ? (
                    <textarea id={'nb-f-' + f.name} value={String(v ?? '')} onChange={(e) => set(f.name, e.target.value)} />
                  ) : f.type === 'richtext' ? (
                    <RichTextField id={'nb-f-' + f.name} value={String(v ?? '')} onChange={(value) => set(f.name, value)} onError={setMsg} />
                  ) : f.type === 'image' ? (
                    <ImageField value={String(v ?? '')} onChange={(x) => set(f.name, x)} onError={setMsg} />
                  ) : f.type === 'boolean' ? (
                    <input id={'nb-f-' + f.name} type="checkbox" checked={!!v} onChange={(e) => set(f.name, e.target.checked)} />
                  ) : f.type === 'select' ? (
                    <select id={'nb-f-' + f.name} value={String(v ?? '')} onChange={(e) => set(f.name, e.target.value)}>
                      <option value="">–</option>
                      {f.options?.map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  ) : (
                    <input
                      id={'nb-f-' + f.name}
                      type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
                      value={String(v ?? '')}
                      onChange={(e) => set(f.name, f.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)}
                    />
                  )}
                </div>
              );
            })}
            <div className="nb-f">
              <label htmlFor="nb-slug">Adresa (slug)</label>
              <input id="nb-slug" value={draft.slug ?? ''} placeholder={first ? slugify(String(draft.data[first] ?? '')) : ''}
                onChange={(e) => setDraft({ ...draft, slug: e.target.value })} />
            </div>
            <div className="nb-f">
              <label htmlFor="nb-pub">Publikováno na webu
                <input id="nb-pub" type="checkbox" checked={draft.status === 'published'}
                  onChange={(e) => setDraft({ ...draft, status: e.target.checked ? 'published' : 'draft' })} /></label>
            </div>
            <div className="nb-row">
              <button className="nb-btn" onClick={() => save()}>Uložit</button>
              <button className="nb-btn o" onClick={() => { setDraft(null); setMsg(''); }}>Zrušit</button>
            </div>
          </div>
        )}
      </main>
    </>
  );
}

/* ---------- Kořen ---------- */
export function NebulaAdmin() {
  const n = useNebula();
  const [user, setUser] = useState<AuthUser | null | undefined>(n.auth ? undefined : null);

  useEffect(() => {
    if (!n.auth) return;
    let on = true;
    n.auth.getUser().then((u) => on && setUser(u)).catch(() => on && setUser(null));
    const off = n.auth.onChange((u) => on && setUser(u));
    return () => { on = false; off(); };
  }, [n]);

  return (
    <div className="nb">
      <style>{css}</style>
      {n.auth && user === undefined && <main className="nb-main"><div className="nb-msg">Načítám…</div></main>}
      {n.auth && user === null && <main className="nb-main nb-login-main"><Login /></main>}
      {n.auth && user && !user.isAdmin && (
        <main className="nb-main">
          <div className="nb-card">Účet {user.email} nemá oprávnění správce.
            <button className="nb-btn o" onClick={() => n.auth!.signOut()}>Odhlásit</button></div>
        </main>
      )}
      {(!n.auth || (user && user.isAdmin)) && <Workspace user={user ?? null} />}
    </div>
  );
}
