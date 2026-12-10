import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'path'
import { headTags, site, sitemapXml } from './src/seo.ts'

/**
 * Fills <head> from src/seo.ts — title, description, Open Graph, Twitter card,
 * canonical and JSON-LD — in both dev and build, and emits sitemap.xml. The
 * body is prerendered separately by scripts/prerender.mjs.
 */
function seoHead(): Plugin {
  const buildDate = new Date().toISOString().slice(0, 10)

  return {
    name: 'seo-head',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const tags = headTags(buildDate)

        // Preload the one font file every visitor needs, so text paints in the
        // brand typeface without waiting for the stylesheet to request it.
        const font = Object.keys(ctx.bundle ?? {}).find((file) =>
          /plus-jakarta-sans-latin-wght-normal-.*\.woff2$/.test(file),
        )
        if (font) {
          tags.unshift({
            tag: 'link',
            attrs: {
              rel: 'preload',
              as: 'font',
              type: 'font/woff2',
              href: `/${font}`,
              crossorigin: '',
            },
            injectTo: 'head',
          })
        }

        return {
          html: html.replace(/<title>.*?<\/title>/s, `<title>${site.title}</title>`),
          tags,
        }
      },
    },
    generateBundle(options) {
      // Client build only — the SSR pass writes to a throwaway directory.
      if (options.dir?.endsWith('dist-ssr')) return
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml(buildDate) })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), seoHead()],
  define: {
    // Lets the prerendered footer and the hydrating client agree on the year.
    __BUILD_YEAR__: new Date().getFullYear(),
  },
  resolve: {
    alias: {
      '@src': resolve(__dirname, 'src'),
      '@components': resolve(__dirname, 'src/components'),
      '@data': resolve(__dirname, 'src/data'),
      '@hooks': resolve(__dirname, 'src/hooks'),
      '@styles': resolve(__dirname, 'src/styles'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/react-dom/') || id.includes('/react/')) return 'react-vendor'
        },
      },
    },
  },
})
