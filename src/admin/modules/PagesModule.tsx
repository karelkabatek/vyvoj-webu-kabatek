import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

// Typy sekcí = kontrakt mezi adminem a veřejnými komponentami (Sections.astro).
export const SECTION_TYPES: Record<string, { label: string; fields: { key: string; label: string; area?: boolean }[] }> = {
  hero: { label: 'Hero', fields: [{ key: 'title', label: 'Nadpis' }, { key: 'subtitle', label: 'Podnadpis' }, { key: 'cta', label: 'Text tlačítka' }, { key: 'href', label: 'Odkaz' }] },
  text: { label: 'Text', fields: [{ key: 'title', label: 'Nadpis' }, { key: 'body', label: 'Text', area: true }] },
  services: { label: 'Služby (z modulu)', fields: [{ key: 'title', label: 'Nadpis sekce' }] },
  faq: { label: 'FAQ (z modulu)', fields: [{ key: 'title', label: 'Nadpis sekce' }] },
  cta: { label: 'Výzva k akci', fields: [{ key: 'title', label: 'Nadpis' }, { key: 'cta', label: 'Tlačítko' }, { key: 'href', label: 'Odkaz' }] },
};

export default function PagesModule({ siteId }: { siteId: string }) {
  const [pages, setPages] = useState<any[]>([]);
  const [page, setPage] = useState<any | null>(null);
  const [secs, setSecs] = useState<any[]>([]);

  const loadPages = async () => {
    const { data } = await supabase.from('pages').select('*').eq('site_id', siteId).order('slug');
    setPages(data ?? []);
  };
  useEffect(() => { loadPages(); }, [siteId]);

  const open = async (p: any) => {
    setPage(p);
    const { data } = await supabase.from('sections').select('*').eq('page_id', p.id).order('position');
    setSecs(data ?? []);
  };

  const newPage = async () => {
    const title = prompt('Název stránky'); if (!title) return;
    const slug = prompt('Adresa (např. /sluzby)', '/' + title.toLowerCase().replace(/\s+/g, '-')) ?? '/';
    await supabase.from('pages').insert({ site_id: siteId, title, slug });
    loadPages();
  };

  const addSection = (type: string) => setSecs([...secs, { type, visible: true, data: {}, position: secs.length }]);
  const patch = (i: number, p: any) => setSecs(secs.map((s, j) => (j === i ? { ...s, ...p } : s)));
  const swap = (i: number, d: number) => {
    const a = [...secs]; if (!a[i + d]) return;
    [a[i], a[i + d]] = [a[i + d], a[i]]; setSecs(a);
  };

  const save = async (publish: boolean) => {
    // Snapshot starých sekcí do historie, pak přepis (jednoduché a spolehlivé pro malé weby)
    const { data: old } = await supabase.from('sections').select('*').eq('page_id', page.id);
    await supabase.from('page_versions').insert({ site_id: siteId, page_id: page.id, snapshot: old });
    await supabase.from('sections').delete().eq('page_id', page.id);
    await supabase.from('sections').insert(secs.map((s, i) => ({
      site_id: siteId, page_id: page.id, type: s.type, visible: s.visible, data: s.data, position: i })));
    await supabase.from('pages').update({ state: publish ? 'published' : 'draft' }).eq('id', page.id);
    alert(publish ? 'Publikováno' : 'Koncept uložen'); loadPages();
  };

  if (!page) return (
    <div>
      <div className="nb-row"><h2>Stránky</h2><button className="nb-btn nb-p" onClick={newPage}>+ Nová stránka</button></div>
      {pages.map(p => (
        <div className="nb-item" key={p.id}>
          <b style={{ flex: 1 }}>{p.title} <span className="nb-mut">{p.slug}</span></b>
          <span className="nb-tag">{p.state}</span>
          <button className="nb-btn nb-sm" onClick={() => open(p)}>Upravit sekce</button>
        </div>
      ))}
    </div>
  );

  return (
    <div>
      <div className="nb-row">
        <button className="nb-btn" onClick={() => setPage(null)}>← Zpět</button>
        <h2 style={{ flex: 1 }}>{page.title}</h2>
        <button className="nb-btn" onClick={() => save(false)}>Uložit koncept</button>
        <button className="nb-btn nb-p" onClick={() => save(true)}>Publikovat</button>
      </div>
      {secs.map((s, i) => (
        <div className="nb-card" key={i} style={{ marginBottom: 10, opacity: s.visible ? 1 : .55 }}>
          <div className="nb-row">
            <b style={{ flex: 1 }}>{SECTION_TYPES[s.type]?.label ?? s.type}</b>
            <button className="nb-btn nb-sm" onClick={() => swap(i, -1)}>▲</button>
            <button className="nb-btn nb-sm" onClick={() => swap(i, 1)}>▼</button>
            <button className="nb-btn nb-sm" onClick={() => patch(i, { visible: !s.visible })}>{s.visible ? 'Skrýt' : 'Zobrazit'}</button>
            <button className="nb-btn nb-sm" onClick={() => setSecs(secs.filter((_, j) => j !== i))}>Smazat</button>
          </div>
          {SECTION_TYPES[s.type]?.fields.map(f => (
            <div key={f.key}><label>{f.label}</label>
              {f.area
                ? <textarea rows={4} value={s.data[f.key] ?? ''} onChange={e => patch(i, { data: { ...s.data, [f.key]: e.target.value } })} />
                : <input value={s.data[f.key] ?? ''} onChange={e => patch(i, { data: { ...s.data, [f.key]: e.target.value } })} />}
            </div>
          ))}
        </div>
      ))}
      <div className="nb-row">
        <span className="nb-mut">Přidat sekci:</span>
        {Object.entries(SECTION_TYPES).map(([k, v]) => <button key={k} className="nb-btn nb-sm" onClick={() => addSection(k)}>{v.label}</button>)}
      </div>
    </div>
  );
}
