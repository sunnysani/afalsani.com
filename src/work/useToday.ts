import { useEffect, useState } from 'react'
import { dayOf } from './dates'

/** Today's date in the tracker's time zone, rolling over at midnight there. */
export function useToday() {
  const [today, setToday] = useState(() => dayOf())
  useEffect(() => {
    const update = () => setToday(dayOf())
    const timer = window.setInterval(update, 30_000)
    document.addEventListener('visibilitychange', update)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return today
}
