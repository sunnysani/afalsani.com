import { LINK_TYPES, STATUSES, TASKS } from '../constants'
import type { Deadline, LinkType, Status, Task, TaskLink } from '../types'
import type { Env } from './auth'
import { ApiError, notFound } from './errors'

// Firestore's REST representation of a document.
type Value = {
  stringValue?: string
  nullValue?: null
  timestampValue?: string
  arrayValue?: { values?: Value[] }
  mapValue?: { fields?: Fields }
}
type Fields = Record<string, Value>
type Document = { name: string; fields?: Fields; updateTime: string }

/** A task together with the version it was read at, for safe read-then-write. */
export type Stored = { task: Task; version: string }

/** Field values a write may set. `now` asks the server for its own clock. */
export type Changes = Partial<{
  title: string
  notes: string
  status: Status
  deadlines: Deadline[]
  links: TaskLink[]
  createdAt: 'now'
  updatedAt: 'now'
  completedAt: 'now' | null
}>

const text = (value: string): Value => ({ stringValue: value })
const record = (fields: Record<string, string>): Value => ({
  mapValue: { fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, text(v)])) },
})
const list = (values: Value[]): Value => ({ arrayValue: { values } })

function encode(changes: Changes) {
  const fields: Fields = {}
  const serverTimes: string[] = []
  for (const [name, value] of Object.entries(changes)) {
    if (value === undefined) continue
    if (value === 'now' && name.endsWith('At')) serverTimes.push(name)
    else if (value === null) fields[name] = { nullValue: null }
    else if (typeof value === 'string') fields[name] = text(value)
    else if (name === 'deadlines') fields[name] = list((value as Deadline[]).map((d) => record(d)))
    else if (name === 'links') fields[name] = list((value as TaskLink[]).map((l) => record(l)))
  }
  return { fields, serverTimes }
}

const read = (value: Value | undefined) => value?.stringValue ?? ''
const millis = (value: Value | undefined) =>
  value?.timestampValue ? Date.parse(value.timestampValue) : null
const items = (value: Value | undefined) =>
  (value?.arrayValue?.values ?? []).map((item) => item.mapValue?.fields ?? {})

/** Reads a document the same forgiving way the page does. */
function decode(document: Document): Stored {
  const fields = document.fields ?? {}
  const status = read(fields.status) as Status
  return {
    version: document.updateTime,
    task: {
      id: document.name.slice(document.name.lastIndexOf('/') + 1),
      title: read(fields.title),
      notes: read(fields.notes),
      status: STATUSES.includes(status) ? status : STATUSES[0],
      deadlines: items(fields.deadlines).map((item) => ({
        label: read(item.label),
        date: read(item.date),
      })),
      links: items(fields.links).map((item) => {
        const type = read(item.type) as LinkType
        return {
          type: LINK_TYPES.includes(type) ? type : 'Other',
          label: read(item.label),
          url: read(item.url),
        }
      }),
      createdAt: millis(fields.createdAt),
      updatedAt: millis(fields.updatedAt),
      completedAt: millis(fields.completedAt),
    },
  }
}

const ID_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
function newId() {
  const bytes = crypto.getRandomValues(new Uint8Array(20))
  return Array.from(bytes, (byte) => ID_ALPHABET[byte % ID_ALPHABET.length]).join('')
}

/** Thrown when a task changed between reading it and writing it back. */
export class Conflict extends Error {}

/**
 * The tasks collection over Firestore's REST API, called with the owner's ID
 * token so the security rules apply to every request.
 */
export function createStore(env: Env, token: string) {
  const host = env.firestoreEmulatorHost
    ? `http://${env.firestoreEmulatorHost}/v1`
    : 'https://firestore.googleapis.com/v1'
  const database = `projects/${env.projectId}/databases/(default)`
  const path = (id = '') => `${database}/documents/${TASKS}${id && `/${id}`}`

  async function call(method: string, url: string, body?: unknown) {
    const response = await fetch(`${host}/${url}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    }).catch(() => {
      throw new ApiError(502, 'upstream_unavailable', 'Could not reach the database.')
    })
    if (response.ok) return (await response.json().catch(() => ({}))) as Record<string, unknown>

    const failure = (await response.json().catch(() => ({}))) as { error?: { status?: string } }
    const status = failure.error?.status
    if (status === 'NOT_FOUND') throw notFound()
    if (status === 'FAILED_PRECONDITION' || status === 'ABORTED') throw new Conflict()
    if (status === 'PERMISSION_DENIED' || status === 'UNAUTHENTICATED') {
      throw new ApiError(403, 'forbidden', 'This account is not allowed to access tasks.')
    }
    throw new ApiError(502, 'upstream_error', 'The database refused the request.')
  }

  async function commit(id: string, changes: Changes, precondition: Record<string, unknown>, mask: boolean) {
    const { fields, serverTimes } = encode(changes)
    await call('POST', `${database}/documents:commit`, {
      writes: [
        {
          update: { name: path(id), fields },
          // With a mask only the named fields change; without one the document is written whole.
          ...(mask ? { updateMask: { fieldPaths: Object.keys(fields) } } : {}),
          updateTransforms: serverTimes.map((fieldPath) => ({
            fieldPath,
            setToServerValue: 'REQUEST_TIME',
          })),
          currentDocument: precondition,
        },
      ],
    })
  }

  async function get(id: string) {
    return decode((await call('GET', path(id))) as Document)
  }

  return {
    get,

    async list() {
      const tasks: Task[] = []
      let pageToken = ''
      do {
        const page = (await call(
          'GET',
          `${path()}?pageSize=300${pageToken && `&pageToken=${encodeURIComponent(pageToken)}`}`,
        )) as { documents?: Document[]; nextPageToken?: string }
        for (const document of page.documents ?? []) tasks.push(decode(document).task)
        pageToken = page.nextPageToken ?? ''
      } while (pageToken)
      return tasks
    },

    async create(changes: Changes) {
      const id = newId()
      await commit(id, changes, { exists: false }, false)
      return (await get(id)).task
    },

    /** Applies `changes` only if the task is still at `version`; otherwise throws Conflict. */
    async update(id: string, version: string, changes: Changes) {
      await commit(id, changes, { updateTime: version }, true)
      return (await get(id)).task
    },

    async remove(id: string) {
      await call('DELETE', `${path(id)}?currentDocument.exists=true`)
    },
  }
}

export type Store = ReturnType<typeof createStore>
