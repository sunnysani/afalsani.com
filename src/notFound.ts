import { HEIGHT, WIDTH, layers, wavePath } from './components/waveShape.ts'
import { profile } from './data/portfolio.ts'
import { site } from './seo.ts'

/**
 * The 404 page, written to dist/404.html by the `notFoundPage` plugin in
 * vite.config.ts. The host serves it for any address that does not exist, at
 * any depth, so it is one self-contained file: styles are inline, there is no
 * script, and every URL is root-relative. Like seo.ts, keep this file free of
 * DOM APIs and path aliases (the Vite config loader does not resolve them).
 */

// Mirrors the tokens in src/styles/theme.css and the .btn / .wave rules in
// src/styles/index.css.
const STYLE = `
:root{--color-bg:#f7fafc;--color-foreground:#0c2233;--color-muted:#425b6b;--color-primary:#0b6aa3;--color-primary-strong:#08537f;--color-sea-light:#b9deef;--color-sea-mid:#5aacd6;--color-sea:#0b6aa3;color-scheme:light}
*{box-sizing:border-box}
html{background:var(--color-bg)}
body{margin:0;min-height:100vh;min-height:100svh;display:flex;flex-direction:column;background:var(--color-bg);color:var(--color-foreground);font-family:"Plus Jakarta Sans Variable",system-ui,sans-serif;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}
a{color:inherit;text-decoration:none}
:focus-visible{outline:2px solid var(--color-primary);outline-offset:2px;border-radius:4px}
.sea :focus-visible{outline-color:#fff}
::selection{background:var(--color-primary);color:#fff}
.wrap{width:100%;max-width:64rem;margin:0 auto}
header{padding:1.25rem 1.5rem}
.brand{display:inline-flex;align-items:center;gap:.625rem;font-size:.875rem;font-weight:600;letter-spacing:-.025em}
.brand svg{width:1.5rem;height:1.5rem}
main{flex:1;display:flex;flex-direction:column;justify-content:center;padding:2rem 1.5rem 3rem}
.label{margin:0;font-size:.75rem;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--color-primary)}
h1{margin:1.25rem 0 0;font-size:clamp(3rem,10vw,5.25rem);font-weight:600;line-height:1.02;letter-spacing:-.025em}
.lede{margin:1.5rem 0 0;font-size:1.125rem;line-height:1.625;color:var(--color-muted)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;border-radius:10px;border:1px solid transparent;padding:.75rem 1.5rem;font-size:.875rem;font-weight:600;transition:background-color .2s ease,border-color .2s ease,color .2s ease}
.btn-primary{margin-top:2.25rem;background:var(--color-primary);color:#fff}
.btn-primary:hover{background:var(--color-primary-strong)}
.btn-on-sea{border-color:rgba(255,255,255,.7);color:#fff}
.btn-on-sea:hover{background:#fff;border-color:#fff;color:var(--color-sea)}
.waves{position:relative;overflow:hidden;height:5rem;pointer-events:none}
.wave-layer{position:absolute;inset:0}
.wave-bob{animation:wave-bob 6s ease-in-out infinite alternate}
.wave{position:absolute;left:0;top:0;width:200%;height:100%;animation:wave-drift linear infinite;will-change:transform}
.sea{position:relative;margin-top:-2px;background:var(--color-sea);padding:1rem 1.5rem 3rem}
@keyframes wave-drift{to{transform:translateX(-50%)}}
@keyframes wave-bob{to{transform:translateY(6px)}}
@media (min-width:640px){.waves{height:7rem}}
@media (prefers-reduced-motion:reduce){.wave,.wave-bob{animation:none}}
`
  .trim()
  .replace(/\n/g, '')

// The monogram from src/components/Logo.tsx.
const LOGO =
  '<svg viewBox="0 0 32 32" fill="none" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.2">' +
  '<path d="M7 25V8" stroke="currentColor"/><path d="M25 24V7" stroke="currentColor"/>' +
  '<path d="M7 8l18 16" stroke="var(--color-primary)"/></svg>'

const waves = layers
  .map(
    (layer) =>
      `<div class="wave-layer${layer.bob ? ' wave-bob' : ''}"${layer.bob ? ` style="animation-duration:${layer.bob}s"` : ''}>` +
      `<svg class="wave" viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="none" style="animation-duration:${layer.drift}s">` +
      `<path d="${wavePath(layer.periods, layer.amplitude, layer.mid)}" fill="${layer.fill}"/></svg></div>`,
  )
  .join('\n')

/** `font` is the URL of the site's typeface, when the build knows it. */
export function renderNotFound({ font }: { font?: string } = {}) {
  const fontFace = font
    ? `@font-face{font-family:"Plus Jakarta Sans Variable";font-style:normal;font-display:swap;font-weight:200 800;src:url(${font}) format("woff2-variations")}`
    : ''

  return `<!doctype html>
<html lang="en" dir="ltr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex">
<meta name="theme-color" content="${site.themeColor}">
<title>Page not found — ${profile.name}</title>
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
${font ? `<link rel="preload" as="font" type="font/woff2" href="${font}" crossorigin>\n` : ''}<style>${fontFace}${STYLE}</style>
</head>
<body>
<header>
<div class="wrap"><a class="brand" href="/" aria-label="${profile.name} — home">${LOGO}<span>${profile.name}</span></a></div>
</header>
<main>
<div class="wrap">
<p class="label">Error 404</p>
<h1>Page not found</h1>
<p class="lede">There is nothing at this address.</p>
<a class="btn btn-primary" href="/">Back to home <span aria-hidden="true">→</span></a>
</div>
</main>
<div class="waves" aria-hidden="true">
${waves}
</div>
<footer class="sea">
<div class="wrap"><a class="btn btn-on-sea" href="/work/" rel="nofollow">Internal</a></div>
</footer>
</body>
</html>
`
}
