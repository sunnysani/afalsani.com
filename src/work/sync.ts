import { useEffect, useState, useSyncExternalStore } from 'react'

/**
 * Counts text fields with a change that has not been handed to Firestore yet
 * (they save after a short pause in typing), so the status badge can say
 * "Saving…" for the whole time something is in flight.
 */
let pendingDrafts = 0
const listeners = new Set<() => void>()

export function draftPending(delta: 1 | -1) {
  pendingDrafts += delta
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useDraftsPending = () =>
  useSyncExternalStore(
    subscribe,
    () => pendingDrafts > 0,
    () => false,
  )

export function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return online
}
