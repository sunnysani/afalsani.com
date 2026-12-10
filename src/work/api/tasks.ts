import { DONE, LINK_TYPES, STATUSES, TIME_ZONE } from '../constants'
import { GROUPS, compareTasks, groupOf, isDay, nearestDeadline, relativeDay } from '../dates'
import type { GroupKey } from '../dates'
import { guessLabel, guessType, normalizeUrl } from '../links'
import type { Deadline, LinkType, Status, Task, TaskLink } from '../types'
import { badRequest } from './errors'

const MAX_TITLE = 500
const MAX_NOTES = 20_000
const MAX_LABEL = 200
const MAX_ITEMS = 50

const iso = (millis: number | null) => (millis === null ? null : new Date(millis).toISOString())

/** A task as the API returns it: the stored fields plus where it sits in the list today. */
export function present(task: Task, today: string) {
  const nearest = nearestDeadline(task.deadlines, today)
  return {
    id: task.id,
    title: task.title,
    notes: task.notes,
    status: task.status,
    group: groupOf(task, today),
    nearestDeadline: nearest && {
      date: nearest.deadline.date,
      label: nearest.deadline.label,
      daysFromToday: nearest.days,
      relative: relativeDay(nearest.days),
    },
    deadlines: task.deadlines,
    links: task.links,
    createdAt: iso(task.createdAt),
    updatedAt: iso(task.updatedAt),
    completedAt: iso(task.completedAt),
  }
}

// ---- Reading the request body ------------------------------------------------

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function onlyKeys(value: Record<string, unknown>, allowed: readonly string[], where: string) {
  const unknown = Object.keys(value).filter((key) => !allowed.includes(key))
  if (unknown.length) {
    throw badRequest(`Unknown field ${unknown.map((k) => `"${k}"`).join(', ')} in ${where}. Allowed: ${allowed.join(', ')}.`)
  }
}

function string(value: unknown, name: string, max: number) {
  if (typeof value !== 'string') throw badRequest(`"${name}" must be a string.`)
  if (value.length > max) throw badRequest(`"${name}" is longer than ${max} characters.`)
  return value
}

const squash = (value: string) => value.toLowerCase().replace(/[^a-z]/g, '')

/** Accepts "In progress", "in_progress", "inprogress" and so on. */
export function parseStatus(value: unknown): Status {
  const match = typeof value === 'string' && STATUSES.find((s) => squash(s) === squash(value))
  if (!match) throw badRequest(`"status" must be one of: ${STATUSES.join(', ')}.`)
  return match
}

export function parseDeadline(value: unknown): Deadline {
  if (!isObject(value)) throw badRequest('A deadline must be an object like {"date": "2026-12-31", "label": "Launch"}.')
  onlyKeys(value, ['date', 'label'], 'a deadline')
  if (typeof value.date !== 'string' || !isDay(value.date)) {
    throw badRequest('A deadline needs a "date" in YYYY-MM-DD form.')
  }
  const label = value.label === undefined ? '' : string(value.label, 'label', MAX_LABEL).trim()
  return { label, date: value.date }
}

export function parseLink(value: unknown): TaskLink {
  if (!isObject(value)) throw badRequest('A link must be an object like {"url": "https://..."}.')
  onlyKeys(value, ['url', 'type', 'label'], 'a link')
  const url = typeof value.url === 'string' ? normalizeUrl(value.url) : null
  if (!url) throw badRequest('A link needs a "url" that is an http(s) address.')
  // Like the page, guess what the link is from its host unless told.
  let type: LinkType = guessType(url)
  if (value.type !== undefined) {
    const match = LINK_TYPES.find((t) => typeof value.type === 'string' && squash(t) === squash(value.type))
    if (!match) throw badRequest(`A link "type" must be one of: ${LINK_TYPES.join(', ')}.`)
    type = match
  }
  const label =
    value.label === undefined ? guessLabel(url, type) : string(value.label, 'label', MAX_LABEL).trim()
  return { type, label, url }
}

function many<T>(value: unknown, name: string, parse: (item: unknown) => T) {
  if (!Array.isArray(value)) throw badRequest(`"${name}" must be an array.`)
  if (value.length > MAX_ITEMS) throw badRequest(`"${name}" holds more than ${MAX_ITEMS} items.`)
  return value.map(parse)
}

const TASK_FIELDS = ['title', 'notes', 'status', 'deadlines', 'links'] as const

export type TaskInput = Partial<Pick<Task, (typeof TASK_FIELDS)[number]>>

/** Validates the body of a create or an edit. Only the fields that were sent are returned. */
export function parseTask(body: unknown, { create }: { create: boolean }): TaskInput {
  if (!isObject(body)) throw badRequest('Send a JSON object as the request body.')
  onlyKeys(body, TASK_FIELDS, 'the task')
  const input: TaskInput = {}

  if (body.title !== undefined) {
    input.title = string(body.title, 'title', MAX_TITLE).replace(/\s+/g, ' ').trim()
    if (!input.title) throw badRequest('"title" cannot be empty.')
  } else if (create) {
    throw badRequest('"title" is required.')
  }
  if (body.notes !== undefined) input.notes = string(body.notes, 'notes', MAX_NOTES)
  if (body.status !== undefined) input.status = parseStatus(body.status)
  if (body.deadlines !== undefined) input.deadlines = many(body.deadlines, 'deadlines', parseDeadline)
  if (body.links !== undefined) input.links = many(body.links, 'links', parseLink)

  if (!create && Object.keys(input).length === 0) {
    throw badRequest(`Send at least one field to change: ${TASK_FIELDS.join(', ')}.`)
  }
  return input
}

// ---- Listing -------------------------------------------------------------------

const FILTERS = ['status', 'open', 'group', 'due_from', 'due_to', 'q'] as const
const GROUP_KEYS = GROUPS.map((group) => group.key)

type Query = Record<string, unknown>

/** One query parameter as a list: `?status=a,b` and `?status=a&status=b` both work. */
function values(query: Query, name: string) {
  const raw = query[name]
  if (raw === undefined) return null
  const parts = (Array.isArray(raw) ? raw : [raw]).flatMap((part) => String(part).split(','))
  return parts.map((part) => part.trim()).filter(Boolean)
}

function day(query: Query, name: string) {
  const [value, ...rest] = values(query, name) ?? []
  if (value === undefined) return null
  if (rest.length || !isDay(value)) throw badRequest(`"${name}" must be one date in YYYY-MM-DD form.`)
  return value
}

/** Filters and orders tasks the way the /work page shows them. */
export function listTasks(tasks: Task[], query: Query, today: string) {
  const unknown = Object.keys(query).filter((key) => !(FILTERS as readonly string[]).includes(key))
  if (unknown.length) {
    throw badRequest(`Unknown query parameter ${unknown.map((k) => `"${k}"`).join(', ')}. Allowed: ${FILTERS.join(', ')}.`)
  }

  const statuses = values(query, 'status')?.map(parseStatus)
  const groups = values(query, 'group')?.map((value) => {
    const key = GROUP_KEYS.find((group) => group === value.toLowerCase())
    if (!key) throw badRequest(`"group" must be one of: ${GROUP_KEYS.join(', ')}.`)
    return key
  })
  const [open, ...extra] = values(query, 'open') ?? []
  if (extra.length || (open !== undefined && open !== 'true' && open !== 'false')) {
    throw badRequest('"open" must be true or false.')
  }
  const from = day(query, 'due_from')
  const to = day(query, 'due_to')
  const needle = (values(query, 'q') ?? []).join(',').toLowerCase()

  const kept = tasks.filter((task) => {
    if (statuses && !statuses.includes(task.status)) return false
    if (open !== undefined && (task.status !== DONE) !== (open === 'true')) return false
    if (groups && !groups.includes(groupOf(task, today))) return false
    if (from || to) {
      const inRange = task.deadlines.some(
        ({ date }) => isDay(date) && (!from || date >= from) && (!to || date <= to),
      )
      if (!inRange) return false
    }
    if (needle && !`${task.title}\n${task.notes}`.toLowerCase().includes(needle)) return false
    return true
  })

  const order = new Map<GroupKey, number>(GROUP_KEYS.map((key, index) => [key, index]))
  kept.sort((a, b) => {
    const [groupA, groupB] = [groupOf(a, today), groupOf(b, today)]
    return order.get(groupA)! - order.get(groupB)! || compareTasks(groupA, today)(a, b)
  })

  return { today, timeZone: TIME_ZONE, count: kept.length, tasks: kept.map((task) => present(task, today)) }
}
