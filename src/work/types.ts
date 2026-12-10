import type { LINK_TYPES, STATUSES } from './constants'

export type Status = (typeof STATUSES)[number]
export type LinkType = (typeof LINK_TYPES)[number]

/** `date` is a calendar day, YYYY-MM-DD, or '' while it is still being filled in. */
export type Deadline = { label: string; date: string }

export type TaskLink = { type: LinkType; label: string; url: string }

export type Task = {
  id: string
  title: string
  notes: string
  status: Status
  deadlines: Deadline[]
  links: TaskLink[]
  /** Milliseconds since the epoch; null until the server has stamped it. */
  createdAt: number | null
  updatedAt: number | null
  completedAt: number | null
}

/** The fields a row can change. */
export type TaskPatch = Partial<Pick<Task, 'title' | 'notes' | 'status' | 'deadlines' | 'links'>>
