// ─────────────────────────────────────────────────────────────────────────────
// Nebula – konfigurace pro konkrétní web. Jediný soubor, který u zákazníka měníš.
// Administrace používá tmavý motiv Taxee: inkoustové plochy, teplý text a oranžový akcent.
// ─────────────────────────────────────────────────────────────────────────────
export type NebulaConfig = {
  siteId: string;
  brand: string;
  theme: {
    /** inherit = vše z webu (doporučeno) | manual = hodnoty z `manual` níže */
    mode: 'inherit' | 'manual';
    /** color-scheme administrace: auto = podle jasu pozadí webu */
    scheme: 'auto' | 'light' | 'dark';
    /** Názvy CSS proměnných webu. První nalezená (neprázdná) vyhrává. */
    vars: Record<'bg' | 'ink' | 'accent' | 'radius' | 'font' | 'display', string[]>;
    /** Použije se jen v režimu manual (nebo jako výchozí přepis). */
    manual?: Partial<Record<'bg' | 'ink' | 'accent' | 'font' | 'radius', string>>;
  };
};

export const config: NebulaConfig = {
  siteId: import.meta.env.PUBLIC_NEBULA_SITE_ID as string,
  brand: 'nebula',
  theme: {
    mode: 'manual',
    scheme: 'dark',
    vars: {
      bg: ['--bg', '--background', '--color-bg', '--color-background', '--c-bg', '--paper', '--surface'],
      ink: ['--ink', '--text', '--foreground', '--color-text', '--color-fg', '--c-text', '--fg'],
      accent: ['--accent', '--primary', '--brand', '--color-accent', '--color-primary', '--c-accent', '--orange'],
      radius: ['--radius', '--r', '--radius-md', '--border-radius'],
      font: ['--font', '--font-body', '--font-sans', '--font-family'],
      display: ['--font-display', '--font-heading', '--font-title'],
    },
    manual: {
      bg: '#12110e',
      ink: '#f4efe6',
      accent: '#ff5b2e',
      font: '"Bricolage Grotesque",system-ui,sans-serif',
      radius: '14px',
    },
  },
};
