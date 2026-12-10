/**
 * The sea: three flat, filled wave layers drifting sideways at different
 * speeds. The front layer is the same blue as the band it sits on, so the
 * water reads as one body with a moving surface. Pure SVG + CSS (see `.wave`
 * in index.css) and deterministic, so it prerenders and hydrates cleanly.
 */
import { HEIGHT, WIDTH, layers, wavePath } from './waveShape'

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
