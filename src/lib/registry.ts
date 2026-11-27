import type { Field } from '../admin/modules/CrudModule';

export type ModuleDef = {
  key: string; title: string; group: string; icon: string;
  kind: 'crud' | 'custom';
  table?: string; fields?: Field[]; titleKey?: string; sortable?: boolean;
};

// ➜ Nový modul = jeden záznam zde (+ řádek v tabulce `modules`). Admin se poskládá sám.
export const REGISTRY: ModuleDef[] = [
  { key: 'dash', title: 'Přehled', group: 'Základ', icon: '▦', kind: 'custom' },
  { key: 'pages', title: 'Stránky a sekce', group: 'Základ', icon: '❏', kind: 'custom' },
  { key: 'services', title: 'Služby a ceník', group: 'Základ', icon: '✚', kind: 'crud',
    table: 'services', titleKey: 'title', sortable: true,
    fields: [
      { key: 'title', label: 'Nadpis', type: 'text', required: true },
      { key: 'subtitle', label: 'Podnadpis', type: 'text' },
      { key: 'body', label: 'Text', type: 'textarea' },
      { key: 'price', label: 'Cena', type: 'text', placeholder: 'od 790 Kč' },
      { key: 'image_id', label: 'Fotka', type: 'image' },
    ] },
  { key: 'blog', title: 'Blog a aktuality', group: 'Obsah', icon: '✎', kind: 'crud',
    table: 'posts', titleKey: 'title',
    fields: [
      { key: 'title', label: 'Nadpis', type: 'text', required: true },
      { key: 'slug', label: 'Adresa (slug)', type: 'text', required: true },
      { key: 'excerpt', label: 'Perex', type: 'textarea' },
      { key: 'body', label: 'Text', type: 'textarea', rows: 10 },
      { key: 'state', label: 'Stav', type: 'select', options: ['draft', 'published', 'archived'] },
    ] },
  { key: 'faq', title: 'FAQ', group: 'Obsah', icon: '?', kind: 'crud',
    table: 'faqs', titleKey: 'question', sortable: true,
    fields: [
      { key: 'question', label: 'Otázka', type: 'text', required: true },
      { key: 'answer', label: 'Odpověď', type: 'textarea', required: true },
    ] },
  { key: 'reviews', title: 'Recenze', group: 'Marketing', icon: '★', kind: 'crud',
    table: 'reviews', titleKey: 'author',
    fields: [
      { key: 'author', label: 'Autor', type: 'text', required: true },
      { key: 'rating', label: 'Hodnocení (1–5)', type: 'number' },
      { key: 'body', label: 'Text', type: 'textarea' },
      { key: 'visible', label: 'Zobrazit na webu', type: 'bool' },
    ] },
  { key: 'leads', title: 'Poptávky', group: 'Byznys', icon: '✉', kind: 'custom' },
  { key: 'settings', title: 'Nastavení a moduly', group: 'Systém', icon: '⚙', kind: 'custom' },
];
