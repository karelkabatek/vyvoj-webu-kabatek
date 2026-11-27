// Přebírá vzhled z hostitelského webu: barvy, písma a zaoblení.
// Pořadí priorit: přepis v DB (sites.theme) > config.theme.manual > CSS proměnné webu > vypočtené styly webu.
import { config } from '../../nebula.config';

export type Overrides = Partial<Record<'bg' | 'ink' | 'accent' | 'font' | 'radius', string>>;
type RGB = [number, number, number, number];

const parse = (c: string): RGB | null => {
  const m = c.match(/[\d.]+/g);
  return m && m.length >= 3 ? [+m[0], +m[1], +m[2], m[3] !== undefined ? +m[3] : 1] : null;
};

/** Převede libovolnou CSS barvu (hex, hsl, oklch, var(...), shadcn "222 10% 8%") na RGB. */
function toRgb(v?: string): RGB | null {
  if (!v) return null;
  const candidates = [v];
  if (/^[\d.]+(deg)?\s+[\d.]+%\s+[\d.]+%/.test(v)) candidates.push(`hsl(${v})`);
  for (const cand of candidates) {
    const s = document.createElement('span');
    s.style.color = cand;
    if (!s.style.color) continue;
    document.body.appendChild(s);
    const c = getComputedStyle(s).color;
    s.remove();
    const p = parse(c);
    if (p) return p;
  }
  return null;
}

const lum = ([r, g, b]: RGB) => {
  const f = (c: number) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contrast = (a: RGB, b: RGB) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const rgb = (c: RGB) => `rgb(${Math.round(c[0])} ${Math.round(c[1])} ${Math.round(c[2])})`;

function pickVar(names: string[]) {
  const cs = getComputedStyle(document.documentElement);
  for (const n of names) { const v = cs.getPropertyValue(n).trim(); if (v) return v; }
  return '';
}

function probe<K extends keyof CSSStyleDeclaration>(tag: string, prop: K): string {
  const el = document.createElement(tag);
  el.style.position = 'absolute'; el.style.visibility = 'hidden';
  document.body.appendChild(el);
  const v = String(getComputedStyle(el)[prop]);
  el.remove();
  return v;
}

function hostBg(): RGB {
  for (const el of [document.body, document.documentElement]) {
    const c = parse(getComputedStyle(el).backgroundColor);
    if (c && c[3] > 0.5) return c;
  }
  return [255, 255, 255, 1];
}

export function resolveTheme(overrides: Overrides = {}) {
  const t = config.theme, V = t.vars;
  const src: Overrides = { ...(t.mode === 'manual' ? t.manual : {}), ...overrides };

  const bg = toRgb(src.bg) ?? toRgb(pickVar(V.bg)) ?? hostBg();
  let ink = toRgb(src.ink) ?? toRgb(pickVar(V.ink)) ?? parse(getComputedStyle(document.body).color) ?? ([17, 17, 17, 1] as RGB);
  if (contrast(bg, ink) < 4.5) ink = lum(bg) > 0.5 ? [17, 17, 17, 1] : [244, 239, 230, 1];

  let acc = toRgb(src.accent) ?? toRgb(pickVar(V.accent)) ?? parse(probe('a', 'color')) ?? ink;
  if (contrast(acc, bg) < 2.2) acc = ink;
  const accInk: RGB = contrast(acc, [255, 255, 255, 1]) >= contrast(acc, [17, 17, 17, 1]) ? [255, 255, 255, 1] : [17, 17, 17, 1];

  const font = src.font || pickVar(V.font) || getComputedStyle(document.body).fontFamily;
  const display = pickVar(V.display) || probe('h1', 'fontFamily') || font;

  const rRaw = src.radius || pickVar(V.radius) || probe('button', 'borderRadius');
  const rPx = Math.min(24, Math.max(0, parseFloat(rRaw) || 14));
  const dark = t.scheme === 'auto' ? lum(bg) < 0.4 : t.scheme === 'dark';

  return { bg: rgb(bg), ink: rgb(ink), acc: rgb(acc), accInk: rgb(accInk), font, display, r: `${rPx}px`, scheme: dark ? 'dark' : 'light' };
}

export function applyTheme(el: HTMLElement, th: ReturnType<typeof resolveTheme>) {
  const s = el.style;
  s.setProperty('--nb-bg', th.bg); s.setProperty('--nb-ink', th.ink);
  s.setProperty('--nb-acc', th.acc); s.setProperty('--nb-accink', th.accInk);
  s.setProperty('--nb-font', th.font); s.setProperty('--nb-display', th.display);
  s.setProperty('--nb-r', th.r); s.colorScheme = th.scheme;
}

/** Připojí téma k elementu a sleduje změny webu (přepnutí tmavého režimu, načtení fontů). */
export function bindTheme(el: HTMLElement, getOverrides: () => Overrides) {
  const run = () => applyTheme(el, resolveTheme(getOverrides()));
  run();
  const mo = new MutationObserver(run);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'data-mode', 'style'] });
  mo.observe(document.body, { attributes: true, attributeFilter: ['class', 'style'] });
  const mq = matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener('change', run);
  document.fonts?.ready.then(run);
  return () => { mo.disconnect(); mq.removeEventListener('change', run); };
}
