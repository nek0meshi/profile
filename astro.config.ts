import react from '@astrojs/react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: 'https://nek0meshi.github.io',
  base: '/profile',
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
})
