/**
 * Geometry of the sea: three wave layers, back to front. Plain data with no
 * React, so the 404 page (src/notFound.ts) can draw the same water as the
 * hero (Waves.tsx).
 */
export const WIDTH = 1200
export const HEIGHT = 100

/** `periods` full crests across the viewBox, closed down to the bottom edge. */
export function wavePath(periods: number, amplitude: number, mid: number) {
  const half = WIDTH / periods / 2
  let d = `M0 ${mid} Q${half / 2} ${mid - amplitude} ${half} ${mid}`
  for (let i = 2; i <= periods * 2; i++) d += ` T${half * i} ${mid}`
  return `${d} V${HEIGHT} H0 Z`
}

// Back to front. `periods` must be even: the SVG is 200% wide and slides by
// -50%, so each half has to hold a whole number of crests to loop seamlessly.
export const layers = [
  { periods: 2, amplitude: 30, mid: 34, drift: 46, bob: 7, fill: 'var(--color-sea-light)' },
  { periods: 4, amplitude: 24, mid: 52, drift: 31, bob: 5, fill: 'var(--color-sea-mid)' },
  { periods: 6, amplitude: 18, mid: 70, drift: 21, bob: 0, fill: 'var(--color-sea)' },
]
