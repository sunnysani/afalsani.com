import { firebaseConfig, OWNER_EMAIL } from '../config'
import { API_DOCS_URL, DONE } from '../constants'
import { dayOf } from '../dates'
import type { Task } from '../types'
import { createAuth } from './auth'
import type { Env } from './auth'
import { ApiError, badRequest, notFound } from './errors'
import { Conflict, createStore } from './store'
import type { Changes, Store } from './store'
import { listTasks, parseDeadline, parseLink, parseTask, present } from './tasks'
import type { TaskInput } from './tasks'

/** The parts of an HTTP request the API looks at, whatever server delivers them. */
export type ApiRequest = {
  method: string
  /** Path after the function's own name, e.g. "/tasks/abc". */
  path: string
  query: Record<string, unknown>
  headers: Record<string, string | string[] | undefined>
  /** Already-parsed JSON, or the raw text/bytes if the server did not parse it. */
  body: unknown
}
export type ApiResponse = { status: number; body?: unknown; headers?: Record<string, string> }

type Options = Pick<Env, 'authEmulatorHost' | 'firestoreEmulatorHost'> & {
  /** Overrides the real project when running against the emulators. */
  projectId?: string
}

const ID = /^[A-Za-z0-9_-]{1,128}$/
const RETRIES = 5

function header(request: ApiRequest, name: string) {
  const value = request.headers[name]
  return Array.isArray(value) ? value[0] : value
}

function json(body: unknown) {
  let value = body
  if (value instanceof Uint8Array) value = new TextDecoder().decode(value)
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value)
    } catch {
      throw badRequest('The request body is not valid JSON.')
    }
  }
  return value
}

/** What a set of edits means for the stored document, given the task as it is now. */
function changesFor(current: Task, input: TaskInput): Changes {
  const changes: Changes = { ...input, updatedAt: 'now' }
  if (input.status && input.status !== current.status) {
    // Completing stamps the task; reopening clears the stamp. Same as the page.
    if (input.status === DONE) changes.completedAt = 'now'
    else if (current.status === DONE) changes.completedAt = null
  }
  return changes
}

/** Read, change, write back; start over if someone else edited the task in between. */
async function edit(store: Store, id: string, change: (current: Task) => TaskInput) {
  for (let attempt = 1; ; attempt++) {
    const { task, version } = await store.get(id)
    try {
      return await store.update(id, version, changesFor(task, change(task)))
    } catch (error) {
      if (!(error instanceof Conflict) || attempt === RETRIES) throw error
    }
  }
}

/**
 * The tasks API as a plain function from request to response, so it can run
 * behind any HTTP server (functions/index.js wires it to a Cloud Function) and
 * be tested without one.
 */
export function createApi(options: Options = {}) {
  const env: Env = {
    projectId: options.projectId || firebaseConfig.projectId,
    apiKey: firebaseConfig.apiKey,
    ownerEmail: OWNER_EMAIL,
    authEmulatorHost: options.authEmulatorHost,
    firestoreEmulatorHost: options.firestoreEmulatorHost,
  }
  const tokenFor = createAuth(env)

  async function route(request: ApiRequest): Promise<ApiResponse> {
    const method = request.method.toUpperCase()
    const [root, id, sub, ...rest] = request.path.split('/').filter(Boolean)

    if (root === undefined) {
      if (method !== 'GET') throw new ApiError(405, 'method_not_allowed', 'Use GET here.')
      return { status: 200, body: { name: 'Work tasks API', docs: API_DOCS_URL } }
    }
    if (root !== 'tasks' || rest.length) throw notFound('No such endpoint. See the docs: ' + API_DOCS_URL)
    if (id !== undefined && !ID.test(id)) throw notFound()

    const password = header(request, 'x-password') ?? header(request, 'password')
    const store = createStore(env, await tokenFor(password))
    const today = dayOf()
    const task = (stored: Task, status = 200): ApiResponse => ({ status, body: present(stored, today) })

    if (id === undefined) {
      if (method === 'GET') return { status: 200, body: listTasks(await store.list(), request.query, today) }
      if (method === 'POST') {
        const input = parseTask(json(request.body), { create: true })
        const status = input.status ?? 'To do'
        const created = await store.create({
          title: input.title,
          notes: input.notes ?? '',
          status,
          deadlines: input.deadlines ?? [],
          links: input.links ?? [],
          createdAt: 'now',
          updatedAt: 'now',
          completedAt: status === DONE ? 'now' : null,
        })
        return task(created, 201)
      }
      throw new ApiError(405, 'method_not_allowed', 'Use GET or POST on /tasks.')
    }

    if (sub === undefined) {
      if (method === 'GET') return task((await store.get(id)).task)
      if (method === 'PATCH') {
        const input = parseTask(json(request.body), { create: false })
        return task(await edit(store, id, () => input))
      }
      if (method === 'DELETE') {
        await store.remove(id)
        return { status: 204 }
      }
      throw new ApiError(405, 'method_not_allowed', 'Use GET, PATCH or DELETE on /tasks/{id}.')
    }

    // Adding one item without resending the whole list.
    if (sub === 'deadlines' || sub === 'links') {
      if (method !== 'POST') throw new ApiError(405, 'method_not_allowed', `Use POST on /tasks/{id}/${sub}.`)
      const body = json(request.body)
      if (sub === 'deadlines') {
        const deadline = parseDeadline(body)
        return task(await edit(store, id, (current) => ({ deadlines: [...current.deadlines, deadline] })), 201)
      }
      const link = parseLink(body)
      return task(await edit(store, id, (current) => ({ links: [...current.links, link] })), 201)
    }

    throw notFound('No such endpoint. See the docs: ' + API_DOCS_URL)
  }

  return async function handle(request: ApiRequest): Promise<ApiResponse> {
    try {
      return await route(request)
    } catch (error) {
      if (error instanceof ApiError) {
        return { status: error.status, body: { error: { code: error.code, message: error.message } } }
      }
      if (error instanceof Conflict) {
        return {
          status: 409,
          body: { error: { code: 'conflict', message: 'The task kept changing. Try again.' } },
        }
      }
      console.error(error)
      return { status: 500, body: { error: { code: 'internal', message: 'Something went wrong.' } } }
    }
  }
}
