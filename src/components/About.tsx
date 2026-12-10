import { profile } from '@data/portfolio'
import { Reveal } from '@components/Reveal'
import { SectionHeading } from '@components/SectionHeading'

const card =
  'rounded-lg border border-border bg-surface p-5'
const cardLabel = 'text-xs font-semibold uppercase tracking-wider text-faint'

export function About() {
  const { education, certification } = profile

  return (
    <section id="about" className="mx-auto max-w-5xl px-6 py-24 md:py-32">
      <SectionHeading label="About" title="A bit about me" />
      <div className="grid gap-12 md:grid-cols-[1fr_1.4fr] md:items-start md:gap-16">
        {/* Portrait — the human anchor */}
        <Reveal>
          <div className="mx-auto w-full max-w-xs md:mx-0">
            <div className="overflow-hidden rounded-lg border border-border">
              <img
                src={profile.portrait}
                alt={`Portrait of ${profile.name}`}
                width={800}
                height={800}
                loading="lazy"
                decoding="async"
                className="block aspect-square w-full object-cover"
              />
            </div>
            <p className="mt-3 text-sm text-faint">{profile.location}</p>
          </div>
        </Reveal>

        <Reveal delay={120}>
          <p className="text-xl leading-relaxed text-foreground md:text-2xl md:leading-relaxed">
            {profile.intro}
          </p>
          <p className="mt-5 leading-relaxed text-muted">{profile.story}</p>

          <div className="mt-8">
            <h3 className="label">What I'm aiming for</h3>
            <ul className="mt-4 space-y-3">
              {profile.aiming.map((item) => (
                <li key={item} className="flex gap-3 leading-relaxed text-muted">
                  <span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>

      {/* Toolbox — the stack at a glance, grouped so it scans in seconds */}
      <Reveal delay={80} className="mt-14 md:mt-20">
        <h3 className="label">Toolbox</h3>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {profile.skills.map((group) => (
            <div key={group.group} className={card}>
              <h4 className={cardLabel}>{group.group}</h4>
              <ul className="mt-3.5 flex flex-wrap gap-2">
                {group.items.map((item) => (
                  <li key={item} className="pill">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Reveal>

      {/* Credentials — the formal side, kept to two quiet cards */}
      <Reveal delay={80} className="mt-10 md:mt-12">
        <h3 className="label">Background</h3>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className={card}>
            <h4 className={cardLabel}>Education</h4>
            <p className="mt-3 font-medium text-foreground">
              {education.degree}{' '}
              <span className="font-normal text-faint">· {education.year}</span>
            </p>
            <p className="mt-1 text-sm text-muted">{education.school}</p>
            <p className="mt-1 text-sm text-faint">{education.note}</p>
          </div>
          <div className={card}>
            <h4 className={cardLabel}>Certification</h4>
            <p className="mt-3 font-medium text-foreground">{certification.name}</p>
            <p className="mt-1 text-sm text-muted">{certification.issuer}</p>
            <p className="mt-1 text-sm text-faint">{certification.note}</p>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
