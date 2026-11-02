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
    server: {
      cors: true,
      allowedHosts: true,
    },
  },
})
