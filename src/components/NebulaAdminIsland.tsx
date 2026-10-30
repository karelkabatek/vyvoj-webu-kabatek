import { useMemo } from 'react'
import { NebulaAdmin } from '../nebula-cms-react/NebulaAdmin'
import { NebulaProvider } from '../nebula-cms-react/NebulaProvider'
import { createNebulaSupabase } from '../nebula-cms-supabase'
import type { Collection } from '../nebula-cms-core/types'

const collections: Collection[] = [
  {
    name: 'work',
    label: 'Naše práce',
    fields: [
      { name: 'title', label: 'Název projektu', type: 'text', required: true },
      { name: 'description', label: 'Popis', type: 'textarea', required: true },
      { name: 'image', label: 'Obrázek', type: 'image' },
      { name: 'category', label: 'Kategorie', type: 'select', options: ['Web', 'Aplikace', 'E-shop'] },
      { name: 'link', label: 'Odkaz', type: 'text' },
    ],
  },
  {
    name: 'applications',
    label: 'Aplikace',
    fields: [
      { name: 'title', label: 'Název aplikace', type: 'text', required: true },
      { name: 'description', label: 'Text aplikace', type: 'textarea', required: true },
      { name: 'image', label: 'Obrázek', type: 'image' },
      { name: 'link', label: 'Odkaz', type: 'text' },
    ],
  },
  {
    name: 'reviews',
    label: 'Recenze',
    fields: [
      { name: 'name', label: 'Jméno', type: 'text', required: true },
      { name: 'company', label: 'Firma', type: 'text' },
      { name: 'quote', label: 'Recenze', type: 'textarea', required: true },
    ],
  },
  {
    name: 'contacts',
    label: 'Kontakty',
    fields: [
      { name: 'label', label: 'Název kontaktu', type: 'text', required: true },
      { name: 'value', label: 'Hodnota', type: 'text', required: true },
      { name: 'href', label: 'Odkaz', type: 'text' },
    ],
  },
  {
    name: 'settings',
    label: 'Nastavení webu',
    fields: [
      { name: 'key', label: 'Klíč', type: 'text', required: true },
      { name: 'value', label: 'Hodnota', type: 'textarea', required: true },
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
