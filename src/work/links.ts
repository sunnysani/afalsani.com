import type { LinkType, TaskLink } from './types'

/**
 * Turns typed or pasted text into a safe web address, or null if it is not
 * one. Only http(s) is accepted, so a link chip can never run a script.
 */
export function normalizeUrl(input: string): string | null {
  const text = input.trim()
  if (!text || /\s/.test(text)) return null
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`
  try {
    const url = new URL(candidate)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (!url.hostname.includes('.') && url.hostname !== 'localhost') return null
    return url.href
  } catch {
    return null
  }
}

/** Guess what a link is from where it points. Always editable afterwards. */
export function guessType(href: string): LinkType {
  const host = new URL(href).hostname.toLowerCase()
  if (host.includes('jira')) return 'Jira'
  if (host.includes('confluence')) return 'Doc'
  if (host.includes('figma')) return 'Figma'
  if (host.includes('git')) return 'MR'
  if (host === 'docs.google.com') return 'Doc'
  return 'Other'
}

/** A short name from the address where one is obvious, e.g. "ABC-123" or "!42". */
export function guessLabel(href: string, type: LinkType): string {
  const { pathname } = new URL(href)
  if (type === 'Jira') return pathname.match(/[A-Z][A-Z0-9]+-\d+/)?.[0] ?? ''
  if (type === 'MR') {
    const merge = pathname.match(/\/merge_requests\/(\d+)/)
    if (merge) return `!${merge[1]}`
    const pull = pathname.match(/\/pull\/(\d+)/)
    if (pull) return `#${pull[1]}`
  }
  return ''
}

export function linkFromUrl(input: string): TaskLink | null {
  const url = normalizeUrl(input)
  if (!url) return null
  const type = guessType(url)
  return { type, label: guessLabel(url, type), url }
}

/** What a chip shows: the label, or the host when there is none. */
export function linkText(link: TaskLink) {
  if (link.label.trim()) return link.label.trim()
  const url = normalizeUrl(link.url)
  return url ? new URL(url).hostname.replace(/^www\./, '') : link.url
}
