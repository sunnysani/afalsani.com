import { openapi } from './openapi'

/**
 * Renders the OpenAPI document as one static HTML page: everything is in the
 * markup, nothing is fetched or scripted, so a person, a crawler or an AI
 * agent reading the page all get the full reference. Built from the same
 * object as openapi.json, so the two cannot disagree.
 */

// The spec is plain JSON; the renderer walks it loosely.
type Node = Record<string, any>

const METHODS = ['get', 'post', 'patch', 'put', 'delete']

const escape = (value: unknown) =>
  String(value).replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]!)

/** Just enough Markdown for the descriptions: paragraphs, **bold** and `code`. */
const inline = (text: string) =>
  escape(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(https:\/\/[^\s<]+[^\s<.,)])/g, '<a href="$1">$1</a>')
const prose = (text = '') =>
  text
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map((paragraph) => `<p>${inline(paragraph)}</p>`)
    .join('\n')

/** Follows a reference to a shared response or example; schemas stay as links. */
function deref(node: Node): Node {
  if (typeof node?.$ref !== 'string' || node.$ref.startsWith('#/components/schemas/')) return node
  return node.$ref
    .slice(2)
    .split('/')
    .reduce((at: Node, key: string) => at[key], openapi as Node)
}

const pretty = (value: unknown) => escape(JSON.stringify(value, null, 2))
const refName = (schema: Node) => String(schema.$ref).split('/').pop()!

/** A schema's type in a few words, linking to named schemas. */
function typeOf(schema: Node = {}): string {
  if (schema.$ref) return `<a href="#schema-${refName(schema)}">${refName(schema)}</a>`
  if (schema.oneOf) return schema.oneOf.map(typeOf).join(' or ')
  if (schema.enum) return schema.enum.map((value: unknown) => `<code>${escape(JSON.stringify(value))}</code>`).join(' | ')
  if (schema.const !== undefined) return `<code>${escape(JSON.stringify(schema.const))}</code>`
  if (schema.type === 'array') return `array of ${typeOf(schema.items)}`
  const type = Array.isArray(schema.type) ? schema.type.join(' or ') : (schema.type ?? 'any')
  const limits = [
    schema.format,
    schema.minLength && `min ${schema.minLength} chars`,
    schema.maxLength && `max ${schema.maxLength} chars`,
    schema.maxItems && `max ${schema.maxItems} items`,
  ].filter(Boolean)
  return escape(type) + (limits.length ? ` <span class="dim">(${escape(limits.join(', '))})</span>` : '')
}

function properties(schema: Node): string {
  const required: string[] = schema.required ?? []
  const rows = Object.entries<Node>(schema.properties ?? {}).map(([name, property]) => {
    // An inline object (possibly "or null") gets its own fields listed underneath.
    const nested: Node | undefined =
      property.oneOf?.find((option: Node) => option.properties) ?? (property.properties && property)
    const type = nested ? (property.oneOf ? 'object or null' : 'object') : typeOf(property)
    return `<tr>
  <th scope="row"><code>${escape(name)}</code>${required.includes(name) ? ' <span class="req">required</span>' : ''}</th>
  <td>${type}</td>
  <td>${inline(property.description ?? '')}${nested ? properties(nested) : ''}</td>
</tr>`
  })
  if (!rows.length) return ''
  return `<table>
<thead><tr><th scope="col">Field</th><th scope="col">Type</th><th scope="col">Description</th></tr></thead>
<tbody>
${rows.join('\n')}
</tbody>
</table>`
}

function parameters(list: Node[]): string {
  if (!list.length) return ''
  const rows = list.map((parameter) => {
    const examples = parameter.examples
      ? Object.values<Node>(parameter.examples).map((example) => example.value)
      : parameter.example !== undefined
        ? [parameter.example]
        : []
    const shown = examples.map((value) => `<code>${escape(value)}</code>`).join(', ')
    return `<tr>
  <th scope="row"><code>${escape(parameter.name)}</code>${parameter.required ? ' <span class="req">required</span>' : ''}</th>
  <td>${escape(parameter.in)}</td>
  <td>${typeOf(parameter.schema)}</td>
  <td>${inline(parameter.description ?? '')}${shown ? ` <span class="dim">Example: ${shown}</span>` : ''}</td>
</tr>`
  })
  return `<h4>Parameters</h4>
<table>
<thead><tr><th scope="col">Name</th><th scope="col">In</th><th scope="col">Type</th><th scope="col">Description</th></tr></thead>
<tbody>
${rows.join('\n')}
</tbody>
</table>`
}

/** Every example attached to a JSON body, as [caption, value] pairs. */
function examplesOf(content: Node | undefined): [string, unknown][] {
  const media = content?.['application/json']
  if (!media) return []
  if (media.examples) {
    return Object.values<Node>(media.examples)
      .map(deref)
      .map((example) => [example.summary ?? '', example.value])
  }
  return media.example === undefined ? [] : [['', media.example]]
}

const shellQuote = (value: string) => `'${value.replace(/'/g, `'\\''`)}'`

function curl(method: string, path: string, operation: Node, pathParameters: Node[]): string {
  const base = openapi.servers[0].url
  let url = path
  for (const parameter of pathParameters) url = url.replace(`{${parameter.name}}`, String(parameter.example ?? parameter.name))
  const lines = [`curl${method === 'get' ? '' : ` -X ${method.toUpperCase()}`} "${base}${url}"`, '-H "X-Password: $WORK_PASSWORD"']
  const [body] = examplesOf(operation.requestBody?.content)
  if (body) lines.push('-H "Content-Type: application/json"', `-d ${shellQuote(JSON.stringify(body[1]))}`)
  return lines.join(' \\\n  ')
}

function operation(method: string, path: string, item: Node): string {
  const op: Node = item[method]
  const shared: Node[] = item.parameters ?? []
  const all = [...shared, ...(op.parameters ?? [])]
  const bodyContent = op.requestBody?.content
  const bodySchema: Node | undefined = bodyContent?.['application/json']?.schema
  const bodyExamples = examplesOf(bodyContent)

  const responses = Object.entries<Node>(op.responses).map(([status, reference]) => {
    const response = deref(reference)
    const [example] = examplesOf(response.content)
    const schema: Node | undefined = response.content?.['application/json']?.schema
    return `<li>
  <p><strong class="status s${status[0]}">${escape(status)}</strong> ${inline(response.description)}${schema ? ` <span class="dim">Body: ${typeOf(schema)}</span>` : ''}</p>
  ${example && status.startsWith('2') ? `<pre><code>${pretty(example[1])}</code></pre>` : example ? `<pre class="small"><code>${escape(JSON.stringify(example[1]))}</code></pre>` : ''}
</li>`
  })

  return `<section class="operation" id="${escape(op.operationId)}">
<h3><span class="method ${method}">${method.toUpperCase()}</span> <code>${escape(path)}</code></h3>
<p class="summary">${escape(op.summary)} <span class="dim">(operationId: <code>${escape(op.operationId)}</code>)</span></p>
${prose(op.description)}
${parameters(all)}
${
  bodySchema
    ? `<h4>Request body <span class="dim">(JSON, ${typeOf(bodySchema)})</span></h4>
${bodySchema.$ref ? properties((openapi.components.schemas as Node)[refName(bodySchema)]) : properties(bodySchema)}
${bodyExamples.map(([caption, value]) => `<p class="caption">${escape(caption || 'Example')}</p>\n<pre><code>${pretty(value)}</code></pre>`).join('\n')}`
    : ''
}
<h4>Example request</h4>
<pre><code>${escape(curl(method, path, op, shared))}</code></pre>
<h4>Responses</h4>
<ul class="responses">
${responses.join('\n')}
</ul>
</section>`
}

const STYLE = `
:root{color-scheme:light dark;--bg:#f7fafc;--soft:#edf3f7;--surface:#fff;--fg:#0c2233;--muted:#425b6b;--faint:#567080;--border:rgba(12,34,51,.12);--primary:#0b6aa3;--ok:#1b7a4b;--warn:#8a5300;--danger:#b3261e}
@media (prefers-color-scheme:dark){:root{--bg:#0b1620;--soft:#0f1d29;--surface:#122331;--fg:#e4eef4;--muted:#a6bac7;--faint:#8399a8;--border:rgba(160,200,225,.16);--primary:#5fb6e2;--ok:#6fcf9a;--warn:#e2b05a;--danger:#f08a80}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.6 "Plus Jakarta Sans Variable",system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
main{max-width:52rem;margin:0 auto;padding:2rem 1rem 5rem}
h1{font-size:1.75rem;line-height:1.2;margin:0 0 .25rem;letter-spacing:-.01em}
h2{font-size:1.25rem;margin:3rem 0 1rem;padding-bottom:.5rem;border-bottom:1px solid var(--border)}
h3{font-size:1.05rem;margin:0 0 .25rem;display:flex;flex-wrap:wrap;align-items:center;gap:.5rem}
h4{font-size:.75rem;letter-spacing:.08em;text-transform:uppercase;color:var(--faint);margin:1.5rem 0 .5rem}
p{margin:.5rem 0}
a{color:var(--primary)}
code{font:.875em/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
p code,td code,th code,li code{background:var(--soft);border-radius:4px;padding:.1em .35em;overflow-wrap:anywhere}
pre{margin:.5rem 0;padding:.75rem 1rem;background:var(--soft);border:1px solid var(--border);border-radius:10px;overflow-x:auto}
pre.small{padding:.4rem .75rem}
table{width:100%;border-collapse:collapse;font-size:.9rem;margin:.5rem 0}
th,td{text-align:left;vertical-align:top;padding:.5rem .75rem .5rem 0;border-top:1px solid var(--border)}
thead th{border-top:0;font-size:.75rem;letter-spacing:.06em;text-transform:uppercase;color:var(--faint);font-weight:600}
tbody th{font-weight:400;white-space:nowrap}
td table{margin-top:.5rem}
.lede{color:var(--muted);font-size:1.05rem}
.dim{color:var(--faint);font-size:.875em}
.req{color:var(--danger);font-size:.7rem;font-weight:600;letter-spacing:.04em;text-transform:uppercase}
.caption{color:var(--muted);font-size:.875rem;margin-top:1rem}
.summary{font-weight:600}
.operation{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:1.25rem;margin:1rem 0}
.method{font:700 .75rem/1 ui-monospace,SFMono-Regular,Menlo,monospace;border-radius:6px;padding:.4rem .5rem;border:1px solid currentColor}
.get{color:var(--primary)}.post{color:var(--ok)}.patch{color:var(--warn)}.delete{color:var(--danger)}
.status{font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
.s2{color:var(--ok)}.s4,.s5{color:var(--danger)}
.responses{list-style:none;padding:0;margin:0}
.responses li{border-top:1px solid var(--border);padding:.25rem 0}
.facts{display:grid;grid-template-columns:auto 1fr;gap:.25rem 1rem;margin:1.5rem 0;padding:1rem 1.25rem;background:var(--surface);border:1px solid var(--border);border-radius:10px}
.facts dt{color:var(--faint);font-size:.875rem}
.facts dd{margin:0;overflow-wrap:anywhere}
.toc{padding-left:1.25rem}
@media (max-width:40rem){table,thead,tbody,tr,th,td{display:block}thead{display:none}tr{border-top:1px solid var(--border);padding:.5rem 0}th,td{border:0;padding:.1rem 0}}
`

/** `font` is the URL of the site's typeface, when the build knows it. */
export function renderDocs({ font, specPath = 'openapi.json' }: { font?: string; specPath?: string } = {}) {
  const spec: Node = openapi
  const base: string = spec.servers[0].url
  const operations = Object.entries<Node>(spec.paths).flatMap(([path, item]) =>
    METHODS.filter((method) => item[method]).map((method) => ({ path, item, method, op: item[method] as Node })),
  )
  const security: Node = spec.components.securitySchemes.password

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<!-- Documentation for a private tool: readable by anyone with the address, kept out of search results. -->
<meta name="robots" content="noindex, nofollow">
<title>${escape(spec.info.title)}</title>
<meta name="description" content="${escape(spec.info.summary)}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="alternate" type="application/json" href="${escape(specPath)}" title="OpenAPI ${escape(spec.openapi)} document">
<style>${font ? `@font-face{font-family:"Plus Jakarta Sans Variable";font-style:normal;font-display:swap;font-weight:200 800;src:url(${font}) format("woff2-variations")}` : ''}${STYLE}</style>
</head>
<body>
<main>
<h1>${escape(spec.info.title)}</h1>
<p class="lede">${escape(spec.info.summary)} Version ${escape(spec.info.version)}.</p>

<dl class="facts">
<dt>Base URL</dt><dd><code>${escape(base)}</code></dd>
<dt>Authentication</dt><dd>Header <code>${escape(security.name)}: &lt;password&gt;</code> on every request</dd>
<dt>Format</dt><dd>JSON in, JSON out (<code>Content-Type: application/json</code>)</dd>
<dt>OpenAPI ${escape(spec.openapi)}</dt><dd><a href="${escape(specPath)}">${escape(specPath)}</a> (machine-readable version of this page)</dd>
</dl>

<h2 id="overview">Overview</h2>
${prose(spec.info.description)}

<h2 id="quick-start">Quick start</h2>
<p>List what is overdue or due today:</p>
<pre><code>${escape(`curl "${base}/tasks?group=overdue,today" \\\n  -H "X-Password: $WORK_PASSWORD"`)}</code></pre>
<p>Add a task, then mark it done using the <code>id</code> from the response:</p>
<pre><code>${escape(`curl -X POST "${base}/tasks" \\\n  -H "X-Password: $WORK_PASSWORD" \\\n  -H "Content-Type: application/json" \\\n  -d '{"title": "Review notification PRD", "deadlines": [{"date": "2026-12-15"}]}'\n\ncurl -X PATCH "${base}/tasks/<id>" \\\n  -H "X-Password: $WORK_PASSWORD" \\\n  -H "Content-Type: application/json" \\\n  -d '{"status": "Done"}'`)}</code></pre>

<h2 id="endpoints">Endpoints</h2>
<ul class="toc">
${operations.map(({ path, method, op }) => `<li><a href="#${escape(op.operationId)}"><code>${method.toUpperCase()} ${escape(path)}</code></a> ${escape(op.summary)}</li>`).join('\n')}
</ul>
${operations.map(({ path, item, method }) => operation(method, path, item)).join('\n')}

<h2 id="schemas">Schemas</h2>
${Object.entries<Node>(spec.components.schemas)
  .map(
    ([name, schema]) => `<section class="operation" id="schema-${escape(name)}">
<h3><code>${escape(name)}</code></h3>
${prose(schema.description)}
${schema.enum ? `<p>One of: ${typeOf(schema)}</p>` : properties(schema)}
</section>`,
  )
  .join('\n')}
</main>
</body>
</html>
`
}
