import { useEffect, useState } from 'react'
import { profile } from '@data/portfolio'
import { Reveal } from '@components/Reveal'
import { ResumeModal } from '@components/ResumeModal'
import { Waves } from '@components/Waves'

export function Contact() {
  const [copied, setCopied] = useState(false)
  const [resumeOpen, setResumeOpen] = useState(false)

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      window.location.href = `mailto:${profile.email}`
    }
  }

  return (
    <section
      id="contact"
      className="relative mx-auto max-w-5xl overflow-hidden px-6 py-28 text-center md:py-40"
    >
      <Reveal>
        <span className="label">Contact</span>
        <h2 className="mx-auto mt-6 max-w-2xl text-3xl font-semibold tracking-tight md:text-5xl">
          {profile.closing}
        </h2>
        <p className="mx-auto mt-6 max-w-md leading-relaxed text-muted">
          Open to new roles and collaborations.
        </p>

        <div className="mx-auto mt-10 flex w-full max-w-sm flex-col items-stretch justify-center gap-3 sm:max-w-none sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={copyEmail}
            aria-label={`Copy email address ${profile.email}`}
            className="btn btn-primary max-w-full px-5 py-3.5 sm:px-7"
          >
            <span className="truncate">{copied ? 'Copied to clipboard' : profile.email}</span>
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 shrink-0 opacity-80"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              {copied ? (
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              ) : (
                <>
                  <rect x="9" y="9" width="11" height="11" rx="2.5" />
                  <path d="M15 5.5A1.5 1.5 0 0 0 13.5 4h-8A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15" />
                </>
              )}
            </svg>
          </button>
          <span role="status" className="sr-only">
            {copied ? 'Email address copied to clipboard' : ''}
          </span>
          <button
            type="button"
            onClick={() => setResumeOpen(true)}
            className="btn btn-outline px-6 py-3.5 sm:px-7"
          >
            View résumé
          </button>
        </div>

        <p className="mt-8 text-sm text-faint">
          or find me on{' '}
          <a
            href={profile.socials[0].href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted underline decoration-border-strong underline-offset-4 transition-colors hover:text-primary hover:decoration-primary"
          >
            LinkedIn
          </a>
        </p>
      </Reveal>

      <ResumeModal open={resumeOpen} onClose={() => setResumeOpen(false)} />
    </section>
  )
}

export function Footer() {
  // The page is prerendered, so start from the build year (identical on the
  // server and during hydration) and correct it on the client if it has rolled over.
  const [year, setYear] = useState(__BUILD_YEAR__)
  useEffect(() => setYear(new Date().getFullYear()), [])

  return (
    <footer>
      <Waves className="h-16 sm:h-24" />
      <div className="on-sea relative -mt-0.5 bg-sea text-white">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-6 pb-10 pt-4 sm:flex-row">
          <span className="text-sm text-white/90">
            Built in {profile.location.split(',')[0]} · © {year} {profile.name}
          </span>
          <ul className="flex items-center gap-6">
            {profile.socials.map((social) => (
              <li key={social.label}>
                <a
                  href={social.href}
                  target={social.href.startsWith('http') ? '_blank' : undefined}
                  rel="noreferrer"
                  className="text-sm font-medium text-white underline-offset-4 hover:underline"
                >
                  {social.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  )
}
