import { useCallback, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { API_DOCS_PATH, DONE, STATUSES } from '../constants'
import { GROUPS, compareTasks, groupOf } from '../dates'
import type { GroupKey } from '../dates'
import { useDraftsPending, useOnline } from '../sync'
import type { Status, Task } from '../types'
import { signOut } from '../useAuth'
import { addTask, useTasks } from '../useTasks'
import { useToday } from '../useToday'
import { ChevronDown, ChevronRight } from './icons'
import { TaskRow } from './TaskRow'

const OPEN_AT_START: Record<GroupKey, boolean> = {
  overdue: true,
  today: true,
  tomorrow: true,
  week: true,
  later: true,
  none: true,
  done: false,
}

export function Tracker() {
  const { tasks, pendingWrites, error } = useTasks()
  const today = useToday()
  const drafts = useDraftsPending()
  const unsynced = pendingWrites || drafts

  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<Status | ''>('')
  const [open, setOpen] = useState(OPEN_AT_START)
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set())
  // The task being typed in, as it was when typing began. It is filed by that
  // copy so the row does not jump to another group under the cursor.
  const [held, setHeld] = useState<Task | null>(null)

  const toggle = useCallback((id: string) => {
    setExpanded((current) => {
      const next = new Set(current)
      if (!next.delete(id)) next.add(id)
      return next
    })
  }, [])
  const hold = useCallback(
    (task: Task) => setHeld((current) => (current?.id === task.id ? current : task)),
    [],
  )
  const release = useCallback(() => setHeld(null), [])

  const needle = query.trim().toLowerCase()
  const groups = useMemo(() => {
    if (!tasks) return null
    const filed = new Map<GroupKey, { task: Task; placed: Task }[]>()
    for (const task of tasks) {
      const placed = held?.id === task.id ? held : task
      if (status && placed.status !== status) continue
      if (needle && !placed.title.toLowerCase().includes(needle)) continue
      const key = groupOf(placed, today)
      filed.set(key, [...(filed.get(key) ?? []), { task, placed }])
    }
    return GROUPS.flatMap((group) => {
      const items = filed.get(group.key)
      if (!items) return []
      const compare = compareTasks(group.key, today)
      items.sort((a, b) => compare(a.placed, b.placed))
      return [{ ...group, tasks: items.map((item) => item.task) }]
    })
  }, [tasks, held, status, needle, today])

  const filtering = needle !== '' || status !== ''

  return (
    <div className="mx-auto max-w-2xl px-4 pb-24">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 py-4">
        <h1 className="text-lg font-bold tracking-tight">Work</h1>
        <SyncBadge unsynced={unsynced} />
        <div className="ml-auto flex items-center gap-2">
          <a className="btn" href={API_DOCS_PATH} target="_blank" rel="noopener">
            OpenAPI docs
          </a>
          <SignOut unsynced={unsynced} />
        </div>
      </header>

      <main>
        <QuickAdd />

        <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
          <input
            type="search"
            className="field"
            aria-label="Search by title"
            placeholder="Search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <select
            className="field"
            aria-label="Filter by status"
            value={status}
            onChange={(event) => setStatus(event.target.value as Status | '')}
          >
            <option value="">All statuses</option>
            {STATUSES.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-md border border-danger px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        {groups?.length === 0 && (
          <p className="mt-10 text-center text-sm text-faint">
            {filtering ? 'No tasks match.' : 'No tasks yet. Add the first one above.'}
          </p>
        )}

        {groups?.map((group) => {
          // A search or a "Done" filter looks inside the collapsed Done group too.
          const isOpen = open[group.key] || (group.key === 'done' && (needle !== '' || status === DONE))
          return (
            <section key={group.key} className="mt-5" aria-label={group.label}>
              <h2>
                <button
                  type="button"
                  className="-mx-1 flex min-h-11 w-[calc(100%+0.5rem)] items-center gap-1.5 rounded-md px-1 text-left text-sm font-bold"
                  aria-expanded={isOpen}
                  onClick={() => setOpen((current) => ({ ...current, [group.key]: !isOpen }))}
                >
                  <span className="text-faint">{isOpen ? <ChevronDown /> : <ChevronRight />}</span>
                  <span className={group.key === 'overdue' ? 'text-danger' : ''}>{group.label}</span>
                  <span className="font-semibold text-faint">{group.tasks.length}</span>
                </button>
              </h2>
              {isOpen && (
                <ul className="mt-1 grid gap-2">
                  {group.tasks.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      today={today}
                      expanded={expanded.has(task.id)}
                      onToggle={toggle}
                      onHold={hold}
                      onRelease={release}
                    />
                  ))}
                </ul>
              )}
            </section>
          )
        })}
      </main>
    </div>
  )
}

/** Type a title, press Enter. */
function QuickAdd() {
  const [title, setTitle] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const clean = title.trim()
    if (!clean) return
    addTask(clean)
    setTitle('')
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <input
        className="field flex-1"
        aria-label="New task title"
        placeholder="Add a task"
        enterKeyHint="done"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <button type="submit" className="btn btn-primary" disabled={!title.trim()}>
        Add
      </button>
    </form>
  )
}

/** Whether everything typed has reached the server, and whether there is a connection. */
function SyncBadge({ unsynced }: { unsynced: boolean }) {
  const online = useOnline()
  const [tone, text] = !online
    ? ['text-warn', unsynced ? 'Offline, will sync' : 'Offline']
    : unsynced
      ? ['text-faint', 'Saving…']
      : ['text-ok', 'Saved']

  return (
    <p role="status" className="flex items-center gap-1.5 text-xs font-semibold text-muted">
      <span className={`dot ${tone}`} />
      {text}
    </p>
  )
}

function SignOut({ unsynced }: { unsynced: boolean }) {
  const [confirming, setConfirming] = useState(false)
  const [leaving, setLeaving] = useState(false)

  const leave = () => {
    setLeaving(true)
    void signOut()
  }

  if (confirming) {
    return (
      <div role="alertdialog" aria-label="Sign out?" className="flex items-center gap-2">
        <span className="text-xs font-semibold text-danger">Unsynced changes will be lost.</span>
        <button type="button" className="btn" autoFocus onClick={() => setConfirming(false)}>
          Stay
        </button>
        <button type="button" className="btn btn-danger" disabled={leaving} onClick={leave}>
          Sign out
        </button>
      </div>
    )
  }

  return (
    <button
      type="button"
      className="btn"
      disabled={leaving}
      // Signing out wipes this device's copy, so ask before dropping unsent work.
      onClick={() => (unsynced ? setConfirming(true) : leave())}
    >
      Sign out
    </button>
  )
}
