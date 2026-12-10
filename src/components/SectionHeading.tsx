import { Reveal } from '@components/Reveal'

type Props = {
  label: string
  title: string
}

/** Shared section header: small label, then a large display title. */
export function SectionHeading({ label, title }: Props) {
  return (
    <Reveal className="mb-12 md:mb-16">
      <span className="label">{label}</span>
      <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight md:text-4xl">
        {title}
      </h2>
    </Reveal>
  )
}
