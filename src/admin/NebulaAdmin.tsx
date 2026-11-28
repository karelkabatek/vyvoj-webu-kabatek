import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { REGISTRY } from '../lib/registry';
import { applyTheme, bindTheme, resolveTheme, type Overrides } from '../lib/theme';
import { config } from '../../nebula.config';
import CrudModule from './modules/CrudModule';
import LeadsModule from './modules/LeadsModule';
import PagesModule from './modules/PagesModule';
import SettingsModule from './modules/SettingsModule';
import Dashboard from './Dashboard';
import './nebula.css';

type Props = { siteId?: string; brand?: string };

export default function NebulaAdmin({ siteId = config.siteId, brand = config.brand }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [session, setSession] = useState<any>(undefined);
  const [enabled, setEnabled] = useState<Set<string>>(new Set());
  const [dbTheme, setDbTheme] = useState<Overrides>({});
  const [cur, setCur] = useState(() => location.hash.slice(1) || 'dash');
  const [mini, setMini] = useState(() => {
    try { const v = localStorage.getItem('nb-mini'); return v == null ? innerWidth <= 1100 : v === '1'; } catch { return false; }
  });
  const [shut, setShut] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState(false);
  const [leads, setLeads] = useState(0);
  const themeRef = useRef<Overrides>({});
  themeRef.current = dbTheme;

  // motiv z hostitelského webu (barvy, písmo, zaoblení) + případný přepis z DB; sleduje změny webu
  useEffect(() => (root.current ? bindTheme(root.current, () => themeRef.current) : undefined), []);
  useEffect(() => { if (root.current) applyTheme(root.current, resolveTheme(dbTheme)); }, [dbTheme]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const loadConfig = async () => {
    const { data: m } = await supabase.from('site_modules').select('module').eq('site_id', siteId).eq('enabled', true);
    setEnabled(new Set((m ?? []).map(x => x.module)));
    const { data: s } = await supabase.from('sites').select('theme').eq('id', siteId).maybeSingle();
    setDbTheme((s?.theme ?? {}) as Overrides);
    const { count } = await supabase.from('leads').select('id', { count: 'exact', head: true }).eq('site_id', siteId).eq('status', 'new');
    setLeads(count ?? 0);
  };
  useEffect(() => { if (session) loadConfig(); }, [session, siteId]);

  useEffect(() => {
    const h = () => setCur(location.hash.slice(1) || 'dash');
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const mq = matchMedia('(min-width:761px)'), c = (e: MediaQueryListEvent) => e.matches && setOpen(false);
    addEventListener('hashchange', h); addEventListener('keydown', k); mq.addEventListener('change', c);
    return () => { removeEventListener('hashchange', h); removeEventListener('keydown', k); mq.removeEventListener('change', c); };
  }, []);

  const go = (k: string) => { setCur(k); location.hash = k; setOpen(false); };
  const toggleMini = () => { const v = !mini; setMini(v); try { localStorage.setItem('nb-mini', v ? '1' : '0'); } catch {} };

  if (session === undefined) return <div className="nb" ref={root} />;
  if (!session) return <div className="nb nb-login" ref={root}><Login brand={brand} /></div>;

  const visible = REGISTRY.filter(m => ['dash', 'settings'].includes(m.key) || enabled.has(m.key));
  const groups = [...new Set(visible.map(m => m.group))];
  const mod = visible.find(m => m.key === cur) ?? visible[0];

  return (
    <div className={'nb' + (mod.key === 'blog' ? ' blog-view' : '')} ref={root}>
      <div className={'nb-shell' + (mini ? ' mini' : '')}>
        <aside className={'nb-side' + (open ? ' open' : '')} id="nb-side" aria-label="Hlavní navigace">
          <div className="nb-sbrand"><span className="nb-brand"><span>{brand[0]}</span><span className="lb">{brand.slice(1)}</span><i>.</i></span></div>
          {groups.map(g => (
            <section className="nb-grp" key={g}>
              <button className="nb-gh" aria-expanded={!shut[g]} onClick={() => setShut({ ...shut, [g]: !shut[g] })}>
                <span className="lb">{g}</span><span className="nb-chev">▾</span>
              </button>
              <div className={'nb-gb' + (shut[g] ? ' shut' : '')}><div>
                {visible.filter(m => m.group === g).map(m => (
                  <button key={m.key} className="nb-nav" title={m.title} aria-current={m.key === mod.key ? 'page' : undefined} onClick={() => go(m.key)}>
                    <span className="nb-ic">{m.icon}</span><span className="lb">{m.title}</span>
                    {m.key === 'leads' && leads > 0 && <span className="nb-cnt">{leads}</span>}
                  </button>
                ))}
              </div></div>
            </section>
          ))}
          <div className="nb-sfoot">
            <button className="nb-nav" id="nb-mini" title="Sbalit / rozbalit menu" onClick={toggleMini}>
              <span className="nb-ic">{mini ? '»' : '«'}</span><span className="lb">Sbalit menu</span>
            </button>
          </div>
        </aside>
        <div className={'nb-scrim' + (open ? ' on' : '')} onClick={() => setOpen(false)} />

        <div className="nb-main">
          <header className="nb-topbar">
            <button className="nb-iconbtn nb-menu" aria-label="Menu" aria-controls="nb-side" aria-expanded={open} onClick={() => setOpen(!open)}>☰</button>
            <div className="nb-brand nb-mbrand">{brand}<i>.</i></div>
            <div className="nb-sp" />
            <a className="nb-iconbtn nb-ext" href="/" target="_blank" rel="noopener" aria-label="Zobrazit web">↗</a>
            <button className="nb-btn nb-p" onClick={publish}>Publikovat</button>
            <button className="nb-me" aria-label="Odhlásit se" title="Odhlásit se" onClick={() => supabase.auth.signOut()}>
              {(session.user?.email ?? 'U').slice(0, 2).toUpperCase()}
            </button>
          </header>
          <h1 className="nb-h1">{mod.title}</h1>
          <main>
            {mod.key === 'dash' && <Dashboard siteId={siteId} go={go} />}
            {mod.key === 'pages' && <PagesModule siteId={siteId} />}
            {mod.key === 'leads' && <LeadsModule siteId={siteId} />}
            {mod.key === 'settings' && <SettingsModule siteId={siteId} onChange={loadConfig} />}
            {mod.kind === 'crud' && <CrudModule key={mod.key} siteId={siteId} table={mod.table!} fields={mod.fields!} titleKey={mod.titleKey!} sortable={mod.sortable} />}
          </main>
        </div>
      </div>
    </div>
  );

  async function publish() {
    const { data } = await supabase.from('sites').select('deploy_hook').eq('id', siteId).maybeSingle();
    if (!data?.deploy_hook) return alert('Web používá živá data, publikace není potřeba. (Deploy hook není nastavený.)');
    await fetch(data.deploy_hook, { method: 'POST', mode: 'no-cors' });
    alert('Publikace spuštěna. Změny se objeví za chvíli.');
  }
}

function Login({ brand }: { brand: string }) {
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [err, setErr] = useState('');
  const submit = async () => {
    const { error } = await supabase.auth.signInWithPassword({ email, password: pw });
    if (error) setErr('Přihlášení se nepovedlo. Zkontroluj e‑mail a heslo.');
  };
  return (
    <div className="nb-card" style={{ width: 'min(360px,100%)' }}>
      <div className="nb-brand" style={{ marginBottom: 8 }}>{brand}<i>.</i></div>
      <label>E‑mail</label><input value={email} autoComplete="username" onChange={e => setEmail(e.target.value)} />
      <label>Heslo</label><input type="password" value={pw} autoComplete="current-password" onChange={e => setPw(e.target.value)} onKeyDown={e => e.key === 'Enter' && submit()} />
      <button className="nb-btn nb-p" style={{ marginTop: 14, width: '100%', justifyContent: 'center' }} onClick={submit}>Přihlásit se</button>
      <p style={{ color: 'var(--nb-bad)', marginTop: 8 }}>{err}</p>
    </div>
  );
}
