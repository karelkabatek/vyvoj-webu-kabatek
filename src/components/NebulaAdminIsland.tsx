import { useMemo } from 'react'
import { NebulaAdmin } from '../nebula-cms-react/NebulaAdmin'
import { NebulaProvider } from '../nebula-cms-react/NebulaProvider'
import { createNebulaSupabase } from '../nebula-cms-supabase'
import type { Collection } from '../nebula-cms-core/types'

const collections: Collection[] = [
  {
    name: 'site',
    label: 'Základ webu',
    fields: [
      { name: 'brand', label: 'Značka', type: 'text', required: true },
      { name: 'eyebrow', label: 'Horní popisek', type: 'text' },
      { name: 'headline', label: 'Hlavní nadpis', type: 'text', required: true },
      { name: 'description', label: 'Úvodní text', type: 'textarea' },
      { name: 'heroImage', label: 'Hlavní obrázek', type: 'image' },
      { name: 'heroImageAlt', label: 'Popis hlavního obrázku', type: 'text' },
      { name: 'primaryCta', label: 'Hlavní tlačítko', type: 'text' },
      { name: 'primaryCtaHref', label: 'Odkaz hlavního tlačítka', type: 'text' },
    ],
  },
  {
    name: 'info-bar',
    label: 'Horní informační lišta',
    fields: [
      { name: 'message', label: 'Hlavní sdělení', type: 'text', required: true },
      { name: 'secondaryMessage', label: 'Doplňující sdělení', type: 'text' },
      { name: 'ctaLabel', label: 'Text odkazu', type: 'text' },
      { name: 'ctaHref', label: 'Odkaz', type: 'text' },
      { name: 'visible', label: 'Zobrazit lištu', type: 'boolean' },
    ],
  },
  {
    name: 'navigation',
    label: 'Navigace',
    fields: [
      { name: 'label', label: 'Text odkazu', type: 'text', required: true },
      { name: 'href', label: 'Cíl odkazu', type: 'text', required: true },
      { name: 'position', label: 'Pořadí', type: 'number' },
      { name: 'visible', label: 'Zobrazit odkaz', type: 'boolean' },
    ],
  },
  {
    name: 'blog',
    label: 'Blog a aktuality',
    fields: [
      { name: 'title', label: 'Nadpis článku', type: 'text', required: true },
      { name: 'excerpt', label: 'Perex', type: 'textarea', required: true },
      { name: 'coverImage', label: 'Titulní obrázek', type: 'image' },
      { name: 'coverImageAlt', label: 'Alternativní popis titulního obrázku', type: 'text' },
      { name: 'category', label: 'Rubrika', type: 'text' },
      { name: 'author', label: 'Autor', type: 'text' },
      { name: 'publishedAt', label: 'Datum publikace', type: 'date' },
      { name: 'body', label: 'Obsah článku', type: 'richtext', required: true, ai: false },
    ],
  },
  {
    name: 'work',
    label: 'Případové studie',
    fields: [
      { name: 'title', label: 'Název případové studie', type: 'text', required: true },
      { name: 'description', label: 'Popis případové studie', type: 'textarea', required: true },
      { name: 'image', label: 'Grafika pro počítač (desktop)', type: 'image', required: true },
      { name: 'imageAlt', label: 'Alternativní text desktop grafiky', type: 'text', required: true },
      { name: 'mobileImage', label: 'Grafika pro telefon (mobilní)', type: 'image' },
      { name: 'mobileImageAlt', label: 'Alternativní text mobilní grafiky', type: 'text' },
      { name: 'category', label: 'Kategorie', type: 'select', options: ['Web', 'Webová aplikace', 'E-shop', 'Marketing'] },
      { name: 'technologies', label: 'Použité technologie (oddělené čárkou)', type: 'textarea' },
      { name: 'testimonial', label: 'Reference klienta', type: 'textarea' },
      { name: 'reviewAuthor', label: 'Autor reference', type: 'text' },
      { name: 'rating', label: 'Hodnocení klienta (1–5)', type: 'number' },
      { name: 'link', label: 'Odkaz na projekt', type: 'text' },
      { name: 'buttonLabel', label: 'Text tlačítka', type: 'text' },
    ],
  },
  {
    name: 'applications',
    label: 'Naše aplikace',
    fields: [
      { name: 'title', label: 'Název aplikace', type: 'text', required: true },
      { name: 'description', label: 'Text aplikace', type: 'textarea', required: true },
      { name: 'image', label: 'Náhled aplikace', type: 'image', required: true },
      { name: 'imageAlt', label: 'Alternativní text obrázku', type: 'text', required: true },
      { name: 'features', label: 'Funkce a benefity', type: 'textarea' },
      { name: 'link', label: 'Odkaz na aplikaci', type: 'text' },
      { name: 'buttonLabel', label: 'Text tlačítka', type: 'text' },
    ],
  },
  {
    name: 'pricing',
    label: 'Ceník',
    fields: [
      { name: 'title', label: 'Název balíčku', type: 'text', required: true },
      { name: 'subtitle', label: 'Krátký popisek', type: 'text' },
      { name: 'price', label: 'Cena', type: 'text', required: true },
      { name: 'priceSuffix', label: 'Doplněk ceny', type: 'text' },
      { name: 'description', label: 'Popis balíčku', type: 'textarea' },
      { name: 'features', label: 'Co balíček obsahuje', type: 'textarea' },
      { name: 'buttonLabel', label: 'Text tlačítka', type: 'text' },
      { name: 'buttonHref', label: 'Odkaz tlačítka', type: 'text' },
      { name: 'badgeLabel', label: 'Štítek balíčku', type: 'text' },
      { name: 'featured', label: 'Doporučený balíček', type: 'boolean' },
      { name: 'visible', label: 'Zobrazit balíček', type: 'boolean' },
    ],
  },
  {
    name: 'reviews',
    label: 'Reference a recenze',
    fields: [
      { name: 'name', label: 'Jméno', type: 'text', required: true },
      { name: 'company', label: 'Firma / projekt', type: 'text' },
      { name: 'quote', label: 'Text recenze', type: 'textarea', required: true },
      { name: 'avatar', label: 'Fotografie klienta', type: 'image' },
      { name: 'caseStudyLabel', label: 'Text odkazu na případovou studii', type: 'text' },
      { name: 'caseStudyHref', label: 'Odkaz na případovou studii', type: 'text' },
    ],
  },
  {
    name: 'contacts',
    label: 'Kontakty',
    fields: [
      { name: 'label', label: 'Název kontaktu', type: 'text', required: true },
      { name: 'value', label: 'Hodnota', type: 'text', required: true },
      { name: 'href', label: 'Odkaz', type: 'text' },
      { name: 'icon', label: 'Ikona / zkratka', type: 'text' },
      { name: 'visible', label: 'Zobrazit kontakt', type: 'boolean' },
    ],
  },
]

export default function NebulaAdminIsland({ url, anonKey }: { url: string; anonKey: string }) {
  const nebula = useMemo(
    () => url && anonKey ? createNebulaSupabase({ url, anonKey, collections, edith: false, taxee: false }) : null,
    [url, anonKey],
  )

  if (!nebula) {
    return <main className="nb-main"><div className="nb-card">Supabase konfigurace není dostupná.</div></main>
  }

  return <NebulaProvider nebula={nebula}><NebulaAdmin /></NebulaProvider>
}
