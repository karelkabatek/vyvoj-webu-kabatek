import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

const LABEL: Record<string, string> = { new: 'Nová', in_progress: 'Řeší se', done: 'Vyřízeno', spam: 'Spam' };

export default function LeadsModule({ siteId }: { siteId: string }) {
  const [rows, setRows] = useState<any[]>([]);
  const load = async () => {
    const { data } = await supabase.from('leads').select('*')
      .eq('site_id', siteId).order('created_at', { ascending: false });
    setRows(data ?? []);
  };
  useEffect(() => { load(); }, [siteId]);

  const setStatus = async (id: string, status: string) => {
    await supabase.from('leads').update({ status }).eq('id', id); load();
  };

  return (
    <div className="nb-card nb-scroll">
      <table>
        <thead><tr><th>Kdo</th><th>Kontakt</th><th>Zpráva</th><th>Kdy</th><th>Stav</th></tr></thead>
        <tbody>
          {rows.map(l => (
            <tr key={l.id}>
              <td data-l="Kdo">{l.name}</td>
              <td data-l="Kontakt">{l.phone}<br /><span className="nb-mut">{l.email}</span></td>
              <td data-l="Zpráva">{l.message}{l.payload?.price && <div className="nb-mut">Kalkulace: {l.payload.price} Kč</div>}</td>
              <td data-l="Kdy" className="nb-mut">{new Date(l.created_at).toLocaleString('cs-CZ')}</td>
              <td data-l="Stav"><select value={l.status} onChange={e => setStatus(l.id, e.target.value)}>
                {Object.entries(LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <p className="nb-mut">Žádné poptávky. Jakmile někdo vyplní formulář, objeví se tady.</p>}
    </div>
  );
}
