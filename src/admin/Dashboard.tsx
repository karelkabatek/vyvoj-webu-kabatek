import { useEffect, useState } from 'react';
import { PERIODS, axisLabel, tipLabel, loadSeries, pct, type PeriodKey } from '../lib/analytics';

const f = (n: number) => Math.round(n).toLocaleString('cs-CZ');
const Delta = ({ a, b, text }: { a: number; b: number; text: string }) => {
  const d = pct(a, b);
  return <div className="nb-mut nb-sm">{d == null ? '–' : <span style={{ color: d >= 0 ? 'var(--nb-ok)' : 'var(--nb-bad)' }}>{d >= 0 ? '▲' : '▼'} {Math.abs(d)} %</span>} {text}</div>;
};
const Kpi = ({ label, value, unit, a, b, text }: any) => (
  <div className="nb-card"><div className="nb-mut">{label}</div><div className="nb-big">{value} <small>{unit}</small></div><Delta a={a} b={b} text={text} /></div>
);

export default function Dashboard({ siteId, go }: { siteId: string; go: (k: string) => void }) {
  const [k, setK] = useState<PeriodKey>('day');
  const [d, setD] = useState<Awaited<ReturnType<typeof loadSeries>> | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  useEffect(() => { setD(null); setSel(null); loadSeries(siteId, k).then(setD); }, [siteId, k]);

  const P = PERIODS[k];
  const vals = d?.cur.map(r => Number(r.views)) ?? [];
  const mx = Math.max(1, ...vals);
  const step = mx > 1000 ? 100 : mx > 100 ? 50 : 10, nice = Math.ceil(mx / step) * step;
  const hi = sel ?? vals.indexOf(mx);
  const tot = d?.views[0] ?? 0, avg = vals.length ? tot / vals.length : 0;
  const conv = tot ? ((d?.leads[0] ?? 0) / tot) * 100 : 0, convPrev = d?.views[1] ? (d.leads[1] / d.views[1]) * 100 : 0;
  const date = (i: number) => new Date(d!.cur[i].bucket);

  return (
    <>
      <div className="nb-row" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>Analýza webu · {P.range}</h2>
        <div className="nb-seg" role="group" aria-label="Období analýzy">
          {(Object.keys(PERIODS) as PeriodKey[]).map(x => <button key={x} aria-pressed={x === k} onClick={() => setK(x)}>{PERIODS[x].label}</button>)}
        </div>
      </div>

      <div className="nb-grid">
        <Kpi label="Návštěvy" value={f(tot)} unit="zobrazení" a={d?.views[0] ?? 0} b={d?.views[1] ?? 0} text={P.prev} />
        <Kpi label="Unikátní" value={f(d?.visitors[0] ?? 0)} unit="návštěvníků" a={d?.visitors[0] ?? 0} b={d?.visitors[1] ?? 0} text={P.prev} />
        <Kpi label="Poptávky" value={f(d?.leads[0] ?? 0)} unit="poptávek" a={d?.leads[0] ?? 0} b={d?.leads[1] ?? 0} text={P.prev} />
        <Kpi label="Konverze" value={conv.toFixed(1).replace('.', ',')} unit="% návštěv" a={conv} b={convPrev} text={P.prev} />
      </div>

      <div className="nb-card" style={{ marginTop: 14 }}>
        <div className="nb-row"><h2>Návštěvnost</h2><span className="nb-mut nb-sm">osa Y: {P.unit}</span></div>
        {d && tot === 0 && <p className="nb-mut">Zatím žádná data. Vlož na web měření (komponenta <code>Track.astro</code>) a návštěvy se začnou ukládat.</p>}
        <div className="nb-cw">
          <div className="nb-yax"><span>{f(nice)}</span><span>{f(nice / 2)}</span><span>0</span></div>
          <div className="nb-plot">
            <div className="nb-chart">
              {vals.map((v, i) => (
                <i key={i} className={i === hi ? 'hi' : ''} style={{ height: `${(v / nice) * 100}%` }} tabIndex={0}
                   title={`${tipLabel(k, date(i))}: ${f(v)} návštěv`} aria-label={`${tipLabel(k, date(i))}: ${f(v)} návštěv`}
                   onClick={() => setSel(i)} onKeyDown={e => e.key === 'Enter' && setSel(i)} />
              ))}
            </div>
            <div className="nb-xax">{vals.map((_, i) => <span key={i}>{i % P.every === 0 ? axisLabel(k, date(i)) : ''}</span>)}</div>
          </div>
        </div>
        {d && vals.length > 0 && (
          <p className="nb-mut nb-sm" style={{ margin: '10px 0 0' }}>
            {sel != null
              ? <><b>{tipLabel(k, date(sel))}</b>: {f(vals[sel])} návštěv</>
              : <>Celkem <b>{f(tot)}</b> návštěv · průměr <b>{f(avg)}</b> návštěv/{P.per} · maximum <b>{f(mx)}</b> ({tipLabel(k, date(vals.indexOf(mx)))})</>}
          </p>
        )}
      </div>

      <div className="nb-card" style={{ marginTop: 14 }}>
        <h2>Rychlé akce</h2>
        <div className="nb-row" style={{ margin: 0 }}>
          <button className="nb-btn" onClick={() => go('services')}>+ Služba</button>
          <button className="nb-btn" onClick={() => go('blog')}>+ Příspěvek</button>
          <button className="nb-btn" onClick={() => go('leads')}>Poptávky</button>
          <button className="nb-btn" onClick={() => go('pages')}>Upravit stránky</button>
        </div>
      </div>
    </>
  );
}
