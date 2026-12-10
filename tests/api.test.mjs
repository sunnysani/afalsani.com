// End-to-end tests for the tasks API (the built functions/lib/api.js) against
// the Auth and Firestore emulators, so the real sign-in, the security rules and
// Firestore's REST behaviour are all exercised. Run with `pnpm test:api`.
import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'
import { createApi } from '../functions/lib/api.js'

const PROJECT = 'demo-afalsani'
const FIRESTORE = process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8080'
const PASSWORD = process.env.WORK_EMULATOR_PASSWORD ?? 'emulator-only'

const api = createApi({
  projectId: PROJECT,
  authEmulatorHost: process.env.FIREBASE_AUTH_EMULATOR_HOST ?? '127.0.0.1:9099',
  firestoreEmulatorHost: FIRESTORE,
})

/** Calls the API as the owner unless told otherwise. */
const call = (method, path, { body, query = {}, password = PASSWORD } = {}) =>
  api({ method, path, query, body, headers: password === null ? {} : { 'x-password': password } })

const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' })
const day = (offset = 0) => dayFormat.format(Date.now() + offset * 86_400_000)
const titles = (response) => response.body.tasks.map((task) => task.title)

before(async () => {
  await fetch(`http://${FIRESTORE}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, {
    method: 'DELETE',
  })
})

describe('access', () => {
  it('describes itself without a password', async () => {
    const response = await call('GET', '/', { password: null })
    assert.equal(response.status, 200)
    assert.match(response.body.docs, /^https:\/\/afalsani\.com\/work\/api\//)
  })

  it('refuses a request with no password', async () => {
    const response = await call('GET', '/tasks', { password: null })
    assert.equal(response.status, 401)
    assert.equal(response.body.error.code, 'unauthorized')
  })

  it('refuses a wrong password, for reads and writes', async () => {
    assert.equal((await call('GET', '/tasks', { password: 'not-it' })).status, 401)
    const write = await call('POST', '/tasks', { password: 'not-it', body: { title: 'x' } })
    assert.equal(write.status, 401)
    assert.equal((await call('GET', '/tasks')).body.count, 0)
  })

  it('also accepts the header spelled "password"', async () => {
    const response = await api({ method: 'GET', path: '/tasks', query: {}, headers: { password: PASSWORD } })
    assert.equal(response.status, 200)
  })
})

describe('tasks', () => {
  let id

  it('creates a task from just a title', async () => {
    const response = await call('POST', '/tasks', { body: { title: '  Write   the report ' } })
    assert.equal(response.status, 201)
    const task = response.body
    id = task.id
    assert.equal(task.title, 'Write the report')
    assert.equal(task.status, 'To do')
    assert.equal(task.group, 'none')
    assert.equal(task.nearestDeadline, null)
    assert.deepEqual([task.notes, task.deadlines, task.links, task.completedAt], ['', [], [], null])
    assert.ok(Date.parse(task.createdAt) && Date.parse(task.updatedAt))
  })

  it('creates a task with everything, guessing link types and labels', async () => {
    const response = await call('POST', '/tasks', {
      body: {
        title: 'Ship checkout',
        notes: 'Waiting on design',
        status: 'in_progress',
        deadlines: [{ date: day(1), label: 'Code freeze' }, { date: day(9) }],
        links: [
          { url: 'jira.example.com/browse/SPCK-12' },
          { url: 'https://gitlab.example.com/shop/-/merge_requests/7', label: 'Checkout MR' },
          { url: 'https://example.com/spec', type: 'prd' },
        ],
      },
    })
    assert.equal(response.status, 201)
    const task = response.body
    assert.equal(task.status, 'In progress')
    assert.equal(task.group, 'tomorrow')
    assert.deepEqual(task.nearestDeadline, {
      date: day(1),
      label: 'Code freeze',
      daysFromToday: 1,
      relative: 'tomorrow',
    })
    assert.deepEqual(task.links, [
      { type: 'Jira', label: 'SPCK-12', url: 'https://jira.example.com/browse/SPCK-12' },
      { type: 'MR', label: 'Checkout MR', url: 'https://gitlab.example.com/shop/-/merge_requests/7' },
      { type: 'PRD', label: '', url: 'https://example.com/spec' },
    ])
  })

  it('rejects bad input with a message that says what to fix', async () => {
    const cases = [
      [{}, /"title" is required/],
      [{ title: '   ' }, /cannot be empty/],
      [{ title: 'x', state: 'Done' }, /Unknown field "state"/],
      [{ title: 'x', status: 'Finished' }, /must be one of: To do/],
      [{ title: 'x', deadlines: [{ date: '31/12/2026' }] }, /YYYY-MM-DD/],
      [{ title: 'x', links: [{ url: 'javascript:alert(1)' }] }, /http\(s\) address/],
      ['{not json', /not valid JSON/],
    ]
    for (const [body, message] of cases) {
      const response = await call('POST', '/tasks', { body })
      assert.equal(response.status, 400, JSON.stringify(body))
      assert.match(response.body.error.message, message)
    }
    assert.equal((await call('PATCH', `/tasks/${id}`, { body: {} })).status, 400)
  })

  it('reads one task, and says 404 for one that does not exist', async () => {
    assert.equal((await call('GET', `/tasks/${id}`)).body.title, 'Write the report')
    assert.equal((await call('GET', '/tasks/doesNotExist')).status, 404)
    assert.equal((await call('PATCH', '/tasks/doesNotExist', { body: { title: 'x' } })).status, 404)
    assert.equal((await call('GET', '/nope')).status, 404)
  })

  it('edits only the fields that were sent', async () => {
    const response = await call('PATCH', `/tasks/${id}`, {
      body: { notes: 'Draft by Friday', deadlines: [{ date: day(-2), label: 'Draft' }] },
    })
    assert.equal(response.status, 200)
    assert.equal(response.body.title, 'Write the report')
    assert.equal(response.body.notes, 'Draft by Friday')
    assert.equal(response.body.group, 'overdue')
    assert.equal(response.body.nearestDeadline.relative, '2 days overdue')
  })

  it('stamps a task when it is completed and clears the stamp when reopened', async () => {
    const done = await call('PATCH', `/tasks/${id}`, { body: { status: 'Done' } })
    assert.equal(done.body.status, 'Done')
    assert.equal(done.body.group, 'done')
    assert.ok(Date.parse(done.body.completedAt))

    const reopened = await call('PATCH', `/tasks/${id}`, { body: { status: 'In review' } })
    assert.equal(reopened.body.status, 'In review')
    assert.equal(reopened.body.completedAt, null)
    assert.equal(reopened.body.group, 'overdue')
  })

  it('adds a deadline and a link without resending the lists', async () => {
    const withDeadline = await call('POST', `/tasks/${id}/deadlines`, { body: { date: day(0), label: 'Review' } })
    assert.equal(withDeadline.status, 201)
    assert.deepEqual(withDeadline.body.deadlines, [
      { label: 'Draft', date: day(-2) },
      { label: 'Review', date: day(0) },
    ])
    assert.equal(withDeadline.body.group, 'today')

    const withLink = await call('POST', `/tasks/${id}/links`, { body: { url: 'https://www.figma.com/design/abc' } })
    assert.equal(withLink.status, 201)
    assert.deepEqual(withLink.body.links, [{ type: 'Figma', label: '', url: 'https://www.figma.com/design/abc' }])
  })

  it('keeps every link when several are added at the same moment', async () => {
    const urls = ['https://example.com/a', 'https://example.com/b', 'https://example.com/c']
    const responses = await Promise.all(urls.map((url) => call('POST', `/tasks/${id}/links`, { body: { url } })))
    assert.deepEqual(responses.map((response) => response.status), [201, 201, 201])
    const saved = (await call('GET', `/tasks/${id}`)).body.links.map((link) => link.url)
    assert.equal(saved.length, 4)
    for (const url of urls) assert.ok(saved.includes(url), url)
  })

  it('lists tasks in the order the page shows them', async () => {
    await call('POST', '/tasks', { body: { title: 'Someday', status: 'Blocked' } })
    await call('POST', '/tasks', { body: { title: 'Old news', status: 'Done', deadlines: [{ date: day(-30) }] } })
    const response = await call('GET', '/tasks')
    assert.equal(response.status, 200)
    assert.equal(response.body.today, day(0))
    assert.equal(response.body.timeZone, 'Asia/Jakarta')
    assert.deepEqual(titles(response), ['Write the report', 'Ship checkout', 'Someday', 'Old news'])
    assert.deepEqual(response.body.tasks.map((task) => task.group), ['today', 'tomorrow', 'none', 'done'])
  })

  it('filters by status, open, group, deadline range and text', async () => {
    const list = async (query) => titles(await call('GET', '/tasks', { query }))
    assert.deepEqual(await list({ status: 'Blocked' }), ['Someday'])
    assert.deepEqual(await list({ status: 'blocked,in_progress' }), ['Ship checkout', 'Someday'])
    assert.deepEqual(await list({ status: ['Done', 'Blocked'] }), ['Someday', 'Old news'])
    assert.deepEqual(await list({ open: 'true' }), ['Write the report', 'Ship checkout', 'Someday'])
    assert.deepEqual(await list({ open: 'false' }), ['Old news'])
    assert.deepEqual(await list({ group: 'today,tomorrow' }), ['Write the report', 'Ship checkout'])
    assert.deepEqual(await list({ group: 'none' }), ['Someday'])
    assert.deepEqual(await list({ due_from: day(1), due_to: day(1) }), ['Ship checkout'])
    assert.deepEqual(await list({ due_to: day(-1) }), ['Write the report', 'Old news'])
    assert.deepEqual(await list({ due_to: day(-1), open: 'true' }), ['Write the report'])
    assert.deepEqual(await list({ q: 'CHECKOUT' }), ['Ship checkout'])
    assert.deepEqual(await list({ q: 'friday' }), ['Write the report'])

    for (const query of [{ state: 'Done' }, { status: 'Nope' }, { due_from: 'tomorrow' }, { open: 'yes' }, { group: 'soon' }]) {
      assert.equal((await call('GET', '/tasks', { query })).status, 400, JSON.stringify(query))
    }
  })

  it('deletes a task', async () => {
    assert.equal((await call('DELETE', `/tasks/${id}`)).status, 204)
    assert.equal((await call('GET', `/tasks/${id}`)).status, 404)
    assert.equal((await call('DELETE', `/tasks/${id}`)).status, 404)
  })

  it('answers 405 for methods an endpoint does not have', async () => {
    assert.equal((await call('PUT', '/tasks')).status, 405)
    assert.equal((await call('POST', '/tasks/abc', { body: {} })).status, 405)
  })
})
