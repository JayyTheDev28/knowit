import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { readSupabaseConfig } from './src/lib/supabase-config.ts'

function shareMetadata(mode: string): Plugin {
  const configured = loadEnv(mode, process.cwd(), 'KNOWIT_SITE_ORIGIN').KNOWIT_SITE_ORIGIN?.trim()

  return {
    name: 'knowit-share-metadata',
    apply: 'build',
    transformIndexHtml(html) {
      if (!configured) return html

      const url = URL.parse(configured)
      if (!url || url.protocol !== 'https:' || url.href !== `${url.origin}/` || !/^[a-z\d.-]+$/i.test(url.hostname)) {
        throw new Error('KNOWIT_SITE_ORIGIN must be a public HTTPS origin without a path, query, fragment, or credentials.')
      }

      return {
        html: html.replace('property="og:image" content="/og-image.png"', `property="og:image" content="${url.origin}/og-image.png"`),
        tags: [{ tag: 'meta', attrs: { property: 'og:url', content: url.href }, injectTo: 'head' }],
      }
    },
  }
}

export default defineConfig(({ mode }) => {
  const config = readSupabaseConfig(loadEnv(mode, process.cwd(), 'VITE_SUPABASE_'))
  if (config.status === 'unsafe-key') {
    throw new Error('VITE_SUPABASE_PUBLISHABLE_KEY must be a Supabase publishable or legacy anon key. Remove any privileged key before starting Vite.')
  }

  return { plugins: [react(), tailwindcss(), shareMetadata(mode)] }
})
