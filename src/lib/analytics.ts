import { supabase } from './supabase';

export const PERIODS = {
  hour:  { label: 'Hodiny', count: 24, unit: 'návštěv / hodinu', per: 'hodinu', range: 'posledních 24 hodin', prev: 'vs. předchozích 24 h', every: 3 },
  day:   { label: 'Dny',    count: 7,  unit: 'návštěv / den',    per: 'den',    range: 'posledních 7 dní',   prev: 'vs. předchozích 7 dní', every: 1 },
  week:  { label: 'Týdny',  count: 8,  unit: 'návštěv / týden',  per: 'týden',  range: 'posledních 8 týdnů', prev: 'vs. předchozích 8 týdnů', every: 1 },
  month: { label: 'Měsíce', count: 12, unit: 'návštěv / měsíc',  per: 'měsíc',  range: 'posledních 12 měsíců', prev: 'vs. předchozích 12 měs.', every: 1 },
  year:  { label: 'Roky',   count: 5,  unit: 'návštěv / rok',    per: 'rok',    range: 'posledních 5 let',   prev: 'vs. předchozích 5 let', every: 1 },
} as const;
export type PeriodKey = keyof typeof PERIODS;

const isoWeek = (d: Date) => {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  return Math.ceil(((+t - +new Date(Date.UTC(t.getUTCFullYear(), 0, 1))) / 864e5 + 1) / 7);
};
const p2 = (n: number) => String(n).padStart(2, '0');

export function axisLabel(k: PeriodKey, d: Date) {
  switch (k) {
    case 'hour': return p2(d.getHours());
    case 'day': return d.toLocaleDateString('cs-CZ', { weekday: 'short' });
    case 'week': return String(isoWeek(d));
    case 'month': return d.toLocaleDateString('cs-CZ', { month: 'short' });
    case 'year': return String(d.getFullYear());
  }
}
export function tipLabel(k: PeriodKey, d: Date) {
  switch (k) {
    case 'hour': return `${p2(d.getHours())}:00–${p2(d.getHours())}:59`;
    case 'day': return d.toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'numeric' });
    case 'week': return `týden ${isoWeek(d)}`;
    case 'month': return d.toLocaleDateString('cs-CZ', { month: 'long', year: 'numeric' });
    case 'year': return String(d.getFullYear());
  }
}

type Row = { bucket: string; views: number; visitors: number };
const count = async (t: string, siteId: string, from: string, to: string) =>
  (await supabase.from(t).select('id', { count: 'exact', head: true })
    .eq('site_id', siteId).gte('created_at', from).lt('created_at', to)).count ?? 0;

export async function loadSeries(siteId: string, k: PeriodKey) {
  const n = PERIODS[k].count;
  const { data } = await supabase.rpc('analytics_series', { p_site: siteId, p_unit: k, p_count: n * 2 });
  const rows: Row[] = data ?? [];
  const cur = rows.slice(-n), prev = rows.slice(0, rows.length - n);
  const from = cur[0]?.bucket ?? new Date().toISOString();
  const prevFrom = prev[0]?.bucket ?? from;
  const now = new Date(Date.now() + 6e4).toISOString();
  const [l1, l0, b1, b0] = await Promise.all([
    count('leads', siteId, from, now), count('leads', siteId, prevFrom, from),
    count('bookings', siteId, from, now), count('bookings', siteId, prevFrom, from),
  ]);
  const sum = (r: Row[], f: 'views' | 'visitors') => r.reduce((a, x) => a + Number(x[f]), 0);
  return { cur, views: [sum(cur, 'views'), sum(prev, 'views')], visitors: [sum(cur, 'visitors'), sum(prev, 'visitors')], leads: [l1, l0], bookings: [b1, b0] };
}

export const pct = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : null);
