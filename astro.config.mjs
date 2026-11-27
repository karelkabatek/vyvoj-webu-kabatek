import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import vercel from '@astrojs/vercel'

export default defineConfig({
  output: 'server',
  adapter: vercel(),
  site: 'https://kabatek.cz',
  integrations: [react()],
  security: {
    allowedDomains: [{}],
  },
  vite: {
    envPrefix: ['PUBLIC_', 'NEXT_PUBLIC_'],
    server: {
      cors: true,
      allowedHosts: true,
    },
  },
})
