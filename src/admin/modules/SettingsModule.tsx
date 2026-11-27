import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { REGISTRY } from '../../lib/registry';

const THEME_FIELDS: [string, string, string][] = [
  ['bg', 'Pozadí', 'např. #12110e'], ['ink', 'Text', 'např. #f4efe6'], ['accent', 'Akcentní barva', 'např. #ff5b2e'],
  ['font', 'Písmo', "např. 'Bricolage Grotesque', sans-serif"], ['radius', 'Zaoblení', 'např. 14px'],
];

export default function SettingsModule({ siteId, onChange }: { siteId: string; onChange: () => void }) {
  const [on, setOn] = useState<Record<string, boolean>>({});
  const [theme, setTheme] = useState<Record<string, string>>({});
  const [canEdit, setCanEdit] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => { (async () => {
    const { data } = await supabase.from('site_modules').select('module,enabled').eq('site_id', siteId);
    setOn(Object.fromEntries((data ?? []).map(m => [m.module, m.enabled])));
    const { data: s } = await supabase.from('sites').select('theme').eq('id', siteId).single();
    setTheme(s?.theme ?? {});
    const { data: u } = await supabase.auth.getUser();
    const { data: m } = await supabase.from('site_members').select('role').eq('site_id', siteId).eq('user_id', u.user?.id).maybeSingle();
    setCanEdit(m?.role === 'owner' || m?.role === 'admin');
  })(); }, [siteId]);

  const toggle = async (module: string, enabled: boolean) => {
    await supabase.from('site_modules').upsert({ site_id: siteId, module, enabled });
    setOn({ ...on, [module]: enabled }); onChange();
  };
  const saveTheme = async (t: Record<string, string>) => {
    const clean = Object.fromEntries(Object.entries(t).filter(([, v]) => v && v.trim()));
    const { error } = await supabase.from('sites').update({ theme: clean }).eq('id', siteId);
    setMsg(error ? error.message : 'Uloženo'); setTheme(clean); onChange();
  };

  return (
    <div className="nb-split">
      <div className="nb-card">
        <h2>Moduly</h2>
        {!canEdit && <p className="nb-mut">Moduly může měnit jen správce webu.</p>}
        {REGISTRY.filter(m => !['dash', 'settings'].includes(m.key)).map(m => (
          <div className="nb-item" key={m.key}>
            <b>{m.icon} {m.title}</b>
            <input type="checkbox" disabled={!canEdit} checked={!!on[m.key]} onChange={e => toggle(m.key, e.target.checked)} aria-label={m.title} />
          </div>
        ))}
      </div>
      <div className="nb-card">
        <h2>Vzhled administrace</h2>
        <p className="nb-mut nb-sm">Ve výchozím stavu admin přebírá barvy, písmo a zaoblení z tvého webu. Vyplněná pole níže je přepíšou. Prázdná pole = dědit z webu.</p>
        {THEME_FIELDS.map(([k, label, ph]) => (
          <div key={k}><label>{label}</label>
            <input value={theme[k] ?? ''} placeholder={ph} disabled={!canEdit} onChange={e => setTheme({ ...theme, [k]: e.target.value })} /></div>
        ))}
        <div className="nb-row" style={{ marginTop: 14, marginBottom: 0 }}>
          <button className="nb-btn nb-p" disabled={!canEdit} onClick={() => saveTheme(theme)}>Uložit vzhled</button>
          <button className="nb-btn" disabled={!canEdit} onClick={() => saveTheme({})}>Dědit z webu</button>
          <span className="nb-mut nb-sm">{msg}</span>
        </div>
      </div>
    </div>
  );
}
