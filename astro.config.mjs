import { defineConfig } from 'astro/config'
import react from '@astrojs/react'

export default defineConfig({
  output: 'static',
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
