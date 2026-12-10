import { DONE, TIME_ZONE } from './constants'
import type { Deadline, Task } from './types'

const DAY = 86_400_000
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** The calendar day (YYYY-MM-DD) in the tracker's time zone. */
export function dayOf(instant: Date | number = new Date()) {
  return dayFormat.format(instant)
}

/** Calendar days are compared as UTC midnights, so DST and local zone never matter. */
const toUtc = (day: string) => Date.parse(`${day}T00:00:00Z`)

export const isDay = (value: string) => ISO_DAY.test(value) && !Number.isNaN(toUtc(value))

/** Whole days from `from` to `to`; negative when `to` is in the past. */
export function daysBetween(from: string, to: string) {
  return Math.round((toUtc(to) - toUtc(from)) / DAY)
}

/** "tomorrow", "in 6 days", "2 days overdue". */
export function relativeDay(days: number) {
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  if (days === -1) return '1 day overdue'
  return days > 0 ? `in ${days} days` : `${-days} days overdue`
}

const shortDate = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})
const shortDateWithYear = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

/** "Fri 11 Dec", with the year once it is not the current one. */
export function formatDay(day: string, today: string) {
  const sameYear = day.slice(0, 4) === today.slice(0, 4)
  return (sameYear ? shortDate : shortDateWithYear).format(toUtc(day)).replace(',', '')
}

export type Nearest = {
  /** Position in `task.deadlines`, so the row can edit it in place. */
  index: number
  deadline: Deadline
  /** Days from today; negative when overdue. */
  days: number
  /** Earlier deadlines that have already gone by while this one is still ahead. */
  passed: number
}

/**
 * The deadline a task is sorted and grouped by: the next one still ahead
 * (today counts), or, when every dated deadline has gone by, the most recent
 * of those. Deadlines without a date are ignored.
 */
export function nearestDeadline(deadlines: Deadline[], today: string): Nearest | null {
  let upcoming: Nearest | null = null
  let latestPast: Nearest | null = null
  let passed = 0

  for (const [index, deadline] of deadlines.entries()) {
    if (!isDay(deadline.date)) continue
    const days = daysBetween(today, deadline.date)
    if (days >= 0) {
      if (!upcoming || days < upcoming.days) upcoming = { index, deadline, days, passed: 0 }
    } else {
      passed += 1
      if (!latestPast || days > latestPast.days) latestPast = { index, deadline, days, passed: 0 }
    }
  }

  return upcoming ? { ...upcoming, passed } : latestPast
}

export const GROUPS = [
  { key: 'overdue', label: 'Overdue' },
  { key: 'today', label: 'Today' },
  { key: 'tomorrow', label: 'Tomorrow' },
  { key: 'week', label: 'This week' },
  { key: 'later', label: 'Later' },
  { key: 'none', label: 'No deadline' },
  { key: 'done', label: 'Done' },
] as const

export type GroupKey = (typeof GROUPS)[number]['key']

/** Days left in the current Monday-to-Sunday week, today excluded. */
function daysLeftInWeek(today: string) {
  const weekday = new Date(toUtc(today)).getUTCDay() // 0 = Sunday
  return (7 - weekday) % 7
}

export function groupOf(task: Task, today: string): GroupKey {
  if (task.status === DONE) return 'done'
  const nearest = nearestDeadline(task.deadlines, today)
  if (!nearest) return 'none'
  if (nearest.days < 0) return 'overdue'
  if (nearest.days === 0) return 'today'
  if (nearest.days === 1) return 'tomorrow'
  return nearest.days <= daysLeftInWeek(today) ? 'week' : 'later'
}

/** Stands in for a timestamp the server has not assigned yet. */
const LAST = Number.MAX_SAFE_INTEGER

/** Order inside a group: soonest deadline first; Done by most recently completed. */
export function compareTasks(group: GroupKey, today: string) {
  return (a: Task, b: Task) => {
    if (group === 'done') return (b.completedAt ?? LAST) - (a.completedAt ?? LAST)
    if (group !== 'none') {
      const byDay =
        (nearestDeadline(a.deadlines, today)?.days ?? 0) -
        (nearestDeadline(b.deadlines, today)?.days ?? 0)
      if (byDay !== 0) return byDay
    }
    // Stable tie-break: oldest first; a task still waiting for its timestamp goes last.
    return (a.createdAt ?? LAST) - (b.createdAt ?? LAST) || a.id.localeCompare(b.id)
  }
}

const stampFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** A timestamp for the row's footer, in the tracker's time zone. */
export const formatStamp = (millis: number) => stampFormat.format(millis)
