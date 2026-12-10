/**
 * The sea: three flat, filled wave layers drifting sideways at different
 * speeds. The front layer is the same blue as the band it sits on, so the
 * water reads as one body with a moving surface. Pure SVG + CSS (see `.wave`
 * in index.css) and deterministic, so it prerenders and hydrates cleanly.
 */
const WIDTH = 1200
const HEIGHT = 100

/** `periods` full crests across the viewBox, closed down to the bottom edge. */
function wavePath(periods: number, amplitude: number, mid: number) {
  const half = WIDTH / periods / 2
  let d = `M0 ${mid} Q${half / 2} ${mid - amplitude} ${half} ${mid}`
  for (let i = 2; i <= periods * 2; i++) d += ` T${half * i} ${mid}`
  return `${d} V${HEIGHT} H0 Z`
}

// Back to front. `periods` must be even: the SVG is 200% wide and slides by
// -50%, so each half has to hold a whole number of crests to loop seamlessly.
const layers = [
  { periods: 2, amplitude: 30, mid: 34, drift: 46, bob: 7, fill: 'var(--color-sea-light)' },
  { periods: 4, amplitude: 24, mid: 52, drift: 31, bob: 5, fill: 'var(--color-sea-mid)' },
  { periods: 6, amplitude: 18, mid: 70, drift: 21, bob: 0, fill: 'var(--color-sea)' },
]

export function Waves({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden className={`waves pointer-events-none ${className}`}>
      {layers.map((layer) => (
        <div
          key={layer.periods}
          className={`wave-layer ${layer.bob ? 'wave-bob' : ''}`}
          style={layer.bob ? { animationDuration: `${layer.bob}s` } : undefined}
        >
          <svg
            className="wave"
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            preserveAspectRatio="none"
            style={{ animationDuration: `${layer.drift}s` }}
          >
            <path d={wavePath(layer.periods, layer.amplitude, layer.mid)} fill={layer.fill} />
          </svg>
        </div>
      ))}
    </div>
  )
}
