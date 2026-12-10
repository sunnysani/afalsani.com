import { useEffect, useState } from 'react'
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore'
import type { DocumentData, QueryDocumentSnapshot, Timestamp } from 'firebase/firestore'
import { DONE, LINK_TYPES, STATUSES, TASKS } from './config'
import { db } from './firebase'
import type { Deadline, LinkType, Status, Task, TaskLink, TaskPatch } from './types'

const text = (value: unknown) => (typeof value === 'string' ? value : '')
const millis = (value: unknown) =>
  value && typeof (value as Timestamp).toMillis === 'function' ? (value as Timestamp).toMillis() : null
const list = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter((item) => item && typeof item === 'object') : []

/** Read a document defensively: a malformed field degrades, it never crashes the list. */
function toTask(snapshot: QueryDocumentSnapshot<DocumentData>): Task {
  // 'estimate' gives new and edited tasks a timestamp right away, before the server confirms it.
  const data = snapshot.data({ serverTimestamps: 'estimate' })
  return {
    id: snapshot.id,
    title: text(data.title),
    notes: text(data.notes),
    status: STATUSES.includes(data.status) ? (data.status as Status) : STATUSES[0],
    deadlines: list(data.deadlines).map(
      (item): Deadline => ({ label: text(item.label), date: text(item.date) }),
    ),
    links: list(data.links).map(
      (item): TaskLink => ({
        type: LINK_TYPES.includes(item.type as LinkType) ? (item.type as LinkType) : 'Other',
        label: text(item.label),
        url: text(item.url),
      }),
    ),
    createdAt: millis(data.createdAt),
    updatedAt: millis(data.updatedAt),
    completedAt: millis(data.completedAt),
  }
}

export type TasksState = {
  /** null until the first snapshot (from the local cache or the server) arrives. */
  tasks: Task[] | null
  /** Local changes the server has not acknowledged yet. */
  pendingWrites: boolean
  error: string | null
}

let reportError: (message: string) => void = () => {}

/**
 * The newest known copy of each task: the last snapshot plus any edits made
 * since. Edits are worked out from this rather than from what a component last
 * rendered, so two quick changes to the same list (adding two links, moving a
 * link twice) cannot overwrite each other.
 */
const latest = new Map<string, Task>()

/** Live view of every task. Changes from any device arrive without a refresh. */
export function useTasks(): TasksState {
  const [state, setState] = useState<TasksState>({ tasks: null, pendingWrites: false, error: null })

  useEffect(() => {
    reportError = (error) => setState((current) => ({ ...current, error }))
    const stop = onSnapshot(
      collection(db, TASKS),
      // Metadata changes tell us when queued writes have reached the server.
      { includeMetadataChanges: true },
      (snapshot) => {
        const tasks = snapshot.docs.map(toTask)
        latest.clear()
        for (const task of tasks) latest.set(task.id, task)
        setState({ tasks, pendingWrites: snapshot.metadata.hasPendingWrites, error: null })
      },
      (error) => reportError(describe(error)),
    )
    return () => {
      stop()
      reportError = () => {}
    }
  }, [])

  return state
}

function describe(error: unknown) {
  const code = (error as { code?: string }).code
  if (code === 'permission-denied') {
    return 'This account is not allowed to read or change tasks (Firestore rules).'
  }
  return 'Could not reach the task list. Changes are kept on this device.'
}

// Writes are not awaited: offline they stay queued until the connection is
// back, and the list already shows them from the local cache. A rejection
// (e.g. the rules refusing it) is surfaced in the page.
const send = (write: Promise<void>) => void write.catch((error) => reportError(describe(error)))

export function addTask(title: string) {
  send(
    setDoc(doc(collection(db, TASKS)), {
      title,
      notes: '',
      status: STATUSES[0],
      deadlines: [],
      links: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      completedAt: null,
    }),
  )
}

/** A set of fields, or a function that derives them from the task as it stands now. */
type Change = TaskPatch | ((current: Task) => TaskPatch)

export function updateTask(task: Task, change: Change) {
  const current = latest.get(task.id) ?? task
  const patch = typeof change === 'function' ? change(current) : change
  const changes: DocumentData = { ...patch, updatedAt: serverTimestamp() }
  if (patch.status && patch.status !== current.status) {
    // Completing stamps the task; reopening clears the stamp.
    if (patch.status === DONE) changes.completedAt = serverTimestamp()
    else if (current.status === DONE) changes.completedAt = null
  }
  latest.set(task.id, { ...current, ...patch })
  send(updateDoc(doc(db, TASKS, task.id), changes))
}

export function removeTask(task: Task) {
  latest.delete(task.id)
  send(deleteDoc(doc(db, TASKS, task.id)))
}
