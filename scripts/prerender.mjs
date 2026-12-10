// Turns the client build into a static page: renders <App /> to HTML with the
// SSR bundle and writes it into dist/index.html, so crawlers, link previews and
// no-JS visitors get the full content. The browser then hydrates that markup.
//
// Runs as the last step of `pnpm build`, after `vite build` (dist/) and
// `vite build --ssr` (dist-ssr/).
import { readFile, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const root = resolve(fileURLToPath(import.meta.url), '../..')
const htmlPath = resolve(root, 'dist/index.html')
const ssrDir = resolve(root, 'dist-ssr')
const placeholder = '<!--app-html-->'

const template = await readFile(htmlPath, 'utf8')
if (!template.includes(placeholder)) {
  throw new Error(`prerender: ${placeholder} not found in dist/index.html`)
}

const { render } = await import(pathToFileURL(resolve(ssrDir, 'entry-server.js')).href)
const appHtml = render()
if (!appHtml.includes('<h1')) {
  throw new Error('prerender: rendered markup has no <h1> — refusing to ship an empty page')
}

// Replacer function, so "$" sequences in the markup are never interpreted.
await writeFile(htmlPath, template.replace(placeholder, () => appHtml))
await rm(ssrDir, { recursive: true, force: true })

console.log(`prerendered dist/index.html (${(appHtml.length / 1024).toFixed(1)} kB of markup)`)
