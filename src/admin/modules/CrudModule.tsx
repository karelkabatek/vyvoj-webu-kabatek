import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

export type Field = {
  key: string; label: string; required?: boolean; placeholder?: string; rows?: number;
  type: 'text' | 'textarea' | 'number' | 'bool' | 'select' | 'image';
  options?: string[];
};
type Props = { siteId: string; table: string; fields: Field[]; titleKey: string; sortable?: boolean };

export default function CrudModule({ siteId, table, fields, titleKey, sortable }: Props) {
  const [rows, setRows] = useState<any[]>([]);
  const [edit, setEdit] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const load = async () => {
    let q = supabase.from(table).select('*').eq('site_id', siteId);
    q = sortable ? q.order('position') : q.order('id', { ascending: false });
    const { data } = await q;
    setRows(data ?? []);
  };
  useEffect(() => { load(); }, [table, siteId]);

  const save = async () => {
    if (fields.some(f => f.required && !edit[f.key])) return setMsg('Vyplň povinná pole');
    setBusy(true);
    const payload = { ...edit, site_id: siteId };
    if (sortable && payload.position == null) payload.position = rows.length;
    const { error } = payload.id
      ? await supabase.from(table).update(payload).eq('id', payload.id)
      : await supabase.from(table).insert(payload);
    setBusy(false);
    if (error) return setMsg(error.message);
    setEdit(null); setMsg('Uloženo'); load();
  };

  const remove = async (id: string) => {
    if (!confirm('Opravdu smazat?')) return;
    await supabase.from(table).delete().eq('id', id); load();
  };

  const move = async (i: number, dir: -1 | 1) => {
    const a = rows[i], b = rows[i + dir]; if (!a || !b) return;
    await Promise.all([
      supabase.from(table).update({ position: i + dir }).eq('id', a.id),
      supabase.from(table).update({ position: i }).eq('id', b.id),
    ]);
    load();
  };

  const upload = async (key: string, file: File) => {
    const path = `${siteId}/${crypto.randomUUID()}-${file.name}`;
    const up = await supabase.storage.from('media').upload(path, file);
    if (up.error) return setMsg(up.error.message);
    const { data } = await supabase.from('media')
      .insert({ site_id: siteId, path, mime: file.type, size_bytes: file.size }).select('id').single();
    setEdit({ ...edit, [key]: data?.id });
  };

  const isBlog = table === 'posts';

  return (
    <div className={isBlog ? 'nb-blog' : 'nb-split'}>
      <div className={isBlog ? 'nb-blog-list' : undefined}>
        <div className="nb-row nb-list-heading">
          <h2>{isBlog ? 'Vaše příběhy' : 'Seznam'}</h2>
          <button className="nb-btn nb-p" onClick={() => setEdit({})}>{isBlog ? '+ Nový příspěvek' : '+ Přidat'}</button>
        </div>
        {rows.length === 0 && <div className={isBlog ? 'nb-blog-empty' : undefined}><p className="nb-mut">{isBlog ? 'Zatím tu nic není.' : 'Zatím tu nic není. Přidej první položku.'}</p></div>}
        {rows.map((r, i) => (
          <div className={isBlog ? 'nb-item nb-blog-item' : 'nb-item'} key={r.id}>
            {sortable && <span className="nb-col">
              <button onClick={() => move(i, -1)} aria-label="Nahoru">▲</button>
              <button onClick={() => move(i, 1)} aria-label="Dolů">▼</button></span>}
            <div className={isBlog ? 'nb-blog-item-title' : undefined}>
              <b>{r[titleKey] || 'Bez názvu'}</b>
              {isBlog && <span className={'nb-tag nb-blog-state ' + (r.state === 'published' ? 'is-published' : '')}>{r.state === 'published' ? 'Publikováno' : r.state === 'archived' ? 'Archivováno' : 'Koncept'}</span>}
            </div>
            <div className="nb-blog-actions">
              <button className="nb-btn nb-sm" onClick={() => setEdit(r)}>Upravit</button>
              <button className="nb-btn nb-sm" onClick={() => remove(r.id)}>Smazat</button>
            </div>
          </div>
        ))}
      </div>

      {edit && (
        <div className="nb-card">
          <h2>{edit.id ? 'Upravit položku' : 'Nová položka'}</h2>
          {fields.map(f => (
            <div key={f.key}>
              <label>{f.label}{f.required && ' *'}</label>
              {f.type === 'textarea' ? <textarea rows={f.rows ?? 3} value={edit[f.key] ?? ''}
                  onChange={e => setEdit({ ...edit, [f.key]: e.target.value })} />
              : f.type === 'bool' ? <input type="checkbox" checked={!!edit[f.key]}
                  onChange={e => setEdit({ ...edit, [f.key]: e.target.checked })} />
              : f.type === 'select' ? <select value={edit[f.key] ?? f.options![0]}
                  onChange={e => setEdit({ ...edit, [f.key]: e.target.value })}>
                  {f.options!.map(o => <option key={o}>{o}</option>)}</select>
              : f.type === 'image' ? <input type="file" accept="image/*"
                  onChange={e => e.target.files?.[0] && upload(f.key, e.target.files[0])} />
              : <input type={f.type === 'number' ? 'number' : 'text'} placeholder={f.placeholder}
                  value={edit[f.key] ?? ''}
                  onChange={e => setEdit({ ...edit, [f.key]: f.type === 'number' ? Number(e.target.value) : e.target.value })} />}
            </div>
          ))}
          <div className="nb-row" style={{ marginTop: 14 }}>
            <button className="nb-btn nb-p" disabled={busy} onClick={save}>Uložit</button>
            <button className="nb-btn" onClick={() => setEdit(null)}>Zrušit</button>
            <span className="nb-mut">{msg}</span>
          </div>
        </div>
      )}
    </div>
  );
}
