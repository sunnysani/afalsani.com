import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'path'
import { headTags, site, sitemapXml } from './src/seo.ts'
import { renderNotFound } from './src/notFound.ts'
import { renderDocs } from './src/work/api/docs.ts'
import { openapiJson } from './src/work/api/openapi.ts'

/**
 * The private task tracker lives at /work. This config serves it in dev; its
 * production build is separate (vite.work.config.ts), so nothing here changes
 * what the public page ships.
 */
const isWorkPage = (path: string) => path.startsWith('/work/')

/** The one font file every visitor needs, as named in this build's output. */
const brandFont = (bundle: Record<string, unknown> = {}) =>
  Object.keys(bundle).find((file) => /plus-jakarta-sans-latin-wght-normal-.*\.woff2$/.test(file))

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
        // /work is private and noindex; it carries its own minimal <head>.
        if (isWorkPage(ctx.path)) return html

        const tags = headTags(buildDate)

        // Preload the one font file every visitor needs, so text paints in the
        // brand typeface without waiting for the stylesheet to request it.
        const font = brandFont(ctx.bundle)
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

/**
 * Writes 404.html (src/notFound.ts), the page the host is set to serve for
 * addresses that do not exist. In dev it is rendered on request.
 */
function notFoundPage(): Plugin {
  return {
    name: 'not-found-page',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] !== '/404.html') return next()
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(renderNotFound())
      })
    },
    generateBundle(options, bundle) {
      // Client build only — the SSR pass writes to a throwaway directory.
      if (options.dir?.endsWith('dist-ssr')) return
      const font = brandFont(bundle)
      this.emitFile({
        type: 'asset',
        fileName: '404.html',
        source: renderNotFound({ font: font && `/${font}` }),
      })
    },
  }
}

/**
 * /work is `work/index.html`. Static hosts (and this repo's S3 website
 * endpoint) redirect /work to /work/ on their own; Vite's dev and preview
 * servers do not, so do it here.
 */
function workRoute(): Plugin {
  const redirect = (
    req: { url?: string },
    res: { statusCode: number; setHeader(name: string, value: string): void; end(): void },
    next: () => void,
  ) => {
    if (req.url?.split('?')[0] !== '/work') return next()
    res.statusCode = 302
    res.setHeader('Location', '/work/')
    res.end()
  }
  // The API docs are written to dist by the /work build; in dev, render them on request.
  const docs = (
    req: { url?: string },
    res: { setHeader(name: string, value: string): void; end(body: string): void },
    next: () => void,
  ) => {
    const path = req.url?.split('?')[0]
    if (path === '/work/api/' || path === '/work/api/index.html') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.end(renderDocs())
    } else if (path === '/work/api/openapi.json') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(openapiJson())
    } else next()
  }
  return {
    name: 'work-route',
    configureServer(server) {
      server.middlewares.use(redirect)
      server.middlewares.use(docs)
    },
    configurePreviewServer(server) {
      server.middlewares.use(redirect)
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), seoHead(), notFoundPage(), workRoute()],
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
