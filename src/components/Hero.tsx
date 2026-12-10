import { profile } from '@data/portfolio'
import { Waves } from '@components/Waves'

/**
 * Hero: who I am on plain paper, then the page meets the water — a moving
 * wave line running into a solid blue band that carries the proof points.
 * Each line above the water rises in once on load via an inline delay.
 */
export function Hero() {
  return (
    <section id="top" className="flex min-h-svh flex-col">
      <div className="flex flex-1 flex-col justify-center px-6 pb-12 pt-28 sm:pb-16">
        <div className="mx-auto w-full max-w-5xl">
          {/* Availability and location — the first thing a recruiter looks for */}
          <p
            className="hero-line flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted"
            style={{ animationDelay: '0ms' }}
          >
            <span aria-hidden className="h-2 w-2 rounded-full bg-emerald-600" />
            <span className="font-medium text-foreground">{profile.availability}</span>
            <span aria-hidden className="text-faint">
              ·
            </span>
            <span>{profile.location}</span>
          </p>

          <h1
            className="hero-line mt-6 text-[3rem] font-semibold leading-[1.02] tracking-tight sm:text-7xl md:text-[5.25rem]"
            style={{ animationDelay: '80ms' }}
          >
            {profile.name}
          </h1>

          <p
            className="hero-line mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-muted sm:text-xl sm:leading-relaxed"
            style={{ animationDelay: '180ms' }}
          >
            <span className="font-medium text-foreground">{profile.role}.</span>{' '}
            {profile.tagline}
          </p>

          {/* Credibility line — surfaced in the first viewport */}
          <p
            className="hero-line mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-faint"
            style={{ animationDelay: '240ms' }}
          >
            <span>
              Currently at <span className="font-medium text-foreground">{profile.current}</span>
            </span>
            <span aria-hidden className="hidden sm:inline">
              ·
            </span>
            <span>
              previously <span className="text-muted">{profile.past.join(', ')}</span>
            </span>
          </p>

          <div
            className="hero-line mt-9 flex flex-wrap items-center gap-3"
            style={{ animationDelay: '320ms' }}
          >
            <a href="#work" className="btn btn-primary group px-6 py-3">
              View work
              <span
                aria-hidden
                className="transition-transform duration-200 group-hover:translate-x-0.5"
              >
                →
              </span>
            </a>
            <a
              href={profile.resumeUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline px-6 py-3"
            >
              View résumé
            </a>
            <a
              href="#contact"
              className="px-2 py-3 text-sm font-medium text-muted underline decoration-border-strong underline-offset-4 transition-colors hover:text-primary hover:decoration-primary"
            >
              Get in touch
            </a>
          </div>
        </div>
      </div>

      {/* The water line, then the proof points a recruiter would otherwise dig for */}
      <Waves className="h-20 sm:h-28" />
      <div className="on-sea relative -mt-0.5 bg-sea px-6 pb-12 pt-4 text-white sm:pb-14">
        <ul className="mx-auto grid max-w-5xl grid-cols-2 gap-x-6 gap-y-7 sm:grid-cols-4">
          {profile.stats.map((stat) => (
            <li key={stat.label}>
              <span className="block text-2xl font-semibold tracking-tight sm:text-3xl">
                {stat.value}
              </span>
              <span className="mt-1 block max-w-[11rem] text-xs leading-relaxed text-white/90 sm:text-sm">
                {stat.label}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
