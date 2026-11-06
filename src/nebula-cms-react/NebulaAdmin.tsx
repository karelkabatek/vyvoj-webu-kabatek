import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { supabase as analyticsClient } from '../lib/supabase';
import { useNebula } from './NebulaProvider';
import { css } from './styles';
import { toDataUrl } from '../nebula-cms-core/image';
import { slugify } from '../nebula-cms-core/utils';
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
  const [range, setRange] = useState<'day' | 'week' | 'month' | 'year'>('week');
  const [events, setEvents] = useState<Array<{ occurred_at: string; visitor_id: string; referrer: string | null }>>([]);
  const [loading, setLoading] = useState(true);
  const labels = { day: 'Dnes', week: 'Tento týden', month: 'Tento měsíc', year: 'Tento rok' };
  const load = useCallback(async () => {
    setLoading(true);
    if (!analyticsClient) { setEvents([]); setLoading(false); return; }
    const days = range === 'day' ? 1 : range === 'week' ? 7 : range === 'month' ? 30 : 365;
    const since = new Date(Date.now() - days * 86400000).toISOString();
    const { data } = await analyticsClient.from('site_analytics_events').select('occurred_at,visitor_id,referrer').gte('occurred_at', since).order('occurred_at', { ascending: true }).limit(5000);
    setEvents(data ?? []);
    setLoading(false);
  }, [range]);
  useEffect(() => { load(); }, [load]);
  const unique = new Set(events.map((event) => event.visitor_id)).size;
  const sourceCounts = events.reduce<Record<string, number>>((acc, event) => { let source = 'Přímý vstup'; try { if (event.referrer) source = new URL(event.referrer).hostname; } catch { source = 'Ostatní'; } acc[source] = (acc[source] ?? 0) + 1; return acc; }, {});
  const sources = Object.entries(sourceCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const metrics = [['Návštěvy', String(events.length), labels[range]], ['Noví návštěvníci', String(unique), 'Unikátní návštěvníci'], ['Průměrná doba', '—', 'Na stránce'], ['Nejčastější zdroj', sources[0]?.[0] ?? '—', 'Odkud lidé přišli']];
  return <section className="nb-analytics" aria-labelledby="analytics-title"><div className="nb-analytics-head"><div><span className="nb-kicker">Přehled návštěvnosti</span><h2 id="analytics-title">Analytika webu</h2></div><div className="nb-range" role="group" aria-label="Období analytiky">{(Object.keys(labels) as Array<keyof typeof labels>).map((key) => <button key={key} className={'nb-btn o nb-sm' + (range === key ? ' active' : '')} onClick={() => setRange(key)}>{labels[key]}</button>)}</div></div><div className="nb-metric-grid">{metrics.map(([label, value, note]) => <div className="nb-metric" key={label}><span>{label}</span><strong>{loading ? '…' : value}</strong><small>{note}</small></div>)}</div><div className="nb-analytics-grid"><div className="nb-analytics-card"><h3>Návštěvnost v čase</h3>{loading ? <div className="nb-empty-chart">Načítám data…</div> : <div className="nb-live-chart" aria-label={`Celkem ${events.length} návštěv`}><span style={{ height: `${Math.max(8, Math.min(100, events.length))}%` }} /></div>}</div><div className="nb-analytics-card"><h3>Odkud návštěvníci přišli</h3>{sources.length ? <div className="nb-source-list">{sources.map(([source, count]) => <div className="nb-source-row" key={source}><span>{source}</span><strong>{count}</strong></div>)}</div> : <div className="nb-empty-list">Bez naměřených zdrojů</div>}</div></div></section>;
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
  const collection = cols.find((c) => c.name === col);
  const first = collection?.fields[0]?.name;
  const sectionCopy: Record<string, { title: string; accent: string; lead: string }> = {
    site: { title: 'Základ webu', accent: 'na jednom místě', lead: 'Spravujte značku, úvodní sdělení, hlavní obrázek a výzvy k akci pro celou homepage.' },
    'info-bar': { title: 'Horní lišta', accent: 'vždy aktuální', lead: 'Upravujte oznámení o kapacitě, doplňující sdělení a odkaz, který návštěvníci uvidí jako první.' },
    navigation: { title: 'Navigace', accent: 'bez hledání', lead: 'Řaďte odkazy v menu, měňte jejich cíle a rozhodujte, které položky se na webu zobrazí.' },
    work: { title: 'Naše práce', accent: 'v nejlepším světle', lead: 'Přidávejte neomezeně projektů, náhledů, popisů, kategorií a odkazů na případové studie.' },
    applications: { title: 'Aplikace', accent: 'které rostou s vámi', lead: 'Spravujte vlastní produkty, jejich obrazové náhledy, benefity, popisy a odkazy na detail.' },
    pricing: { title: 'Ceník', accent: 'jasně a férově', lead: 'Měňte balíčky, ceny, benefity, štítky doporučení i viditelnost bez zásahu do kódu.' },
    reviews: { title: 'Reference', accent: 'které budují důvěru', lead: 'Upravujte příběhy klientů, jména, firmy a odkazy na případové studie.' },
    contacts: { title: 'Kontakty', accent: 'na dosah', lead: 'Mějte e-mail, telefon, sociální sítě a další kontaktní údaje přehledně na jednom místě.' },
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
      id: crypto.randomUUID(), collection: col, data: {}, status: 'draft', updatedAt: '',
      position: entries.length ? Math.min(...entries.map((e) => e.position ?? 0)) - 1 : 0,
    });

  const save = async (e?: Entry) => {
    const target = e ?? draft;
    if (!target || !collection) return;
    const missing = collection.fields.find((f) => f.required && !String(target.data[f.name] ?? '').trim());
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
      <aside className={'nb-sidebar' + (navOpen ? ' is-open' : ' is-collapsed')} aria-label="CMS navigace">
        <div className="nb-sidebar-head"><span className="nb-logo">Nebul<i>a</i></span><button className="nb-collapse" type="button" onClick={() => setNavOpen((open) => !open)} aria-label={navOpen ? 'Sbalit menu' : 'Rozbalit menu'} aria-expanded={navOpen}>{navOpen ? '‹' : '›'}</button></div>
        <div className="nb-tabs" role="tablist" aria-label="Stránky CMS">
          {cols.map((c) => <button key={c.name} className="nb-tab" aria-current={c.name === col} onClick={() => setCol(c.name)} title={c.label ?? c.name}><span className="nb-tab-icon" aria-hidden="true">{collectionIcon(c.name)}</span><span className="nb-tab-label">{c.label ?? c.name}</span></button>)}
        </div>
        <div className="nb-sidebar-actions"><a className="nb-btn o nb-sm" href="/" target="_blank" rel="noreferrer"><span className="nb-tab-icon" aria-hidden="true">↗</span><span className="nb-tab-label">Ukázka webu</span></a>{n.auth && <button className="nb-btn o nb-sm" onClick={() => n.auth!.signOut()} title={user?.email}><span className="nb-tab-icon" aria-hidden="true">↪</span><span className="nb-tab-label">Odhlásit</span></button>}</div>
      </aside>
      <main className="nb-main">
        <div className="nb-stat"><span className="nb-chip">Edith připravena</span><span className="nb-chip">Taxee připraveno</span></div>
        <h1 className="nb-heading">{copy.title}<br /><span>{copy.accent}</span></h1>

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
