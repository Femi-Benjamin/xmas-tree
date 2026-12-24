import process from 'node:process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Link previews need absolute image URLs. Set SITE_URL to override this
// (e.g. if the domain changes or the site moves to another host).
const siteUrl = (
  process.env.SITE_URL || 'https://benjamin-xmas.vercel.app'
).replace(/\/$/, '')

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    react(),
    {
      name: 'site-url',
      transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', siteUrl),
    },
  ],
})
