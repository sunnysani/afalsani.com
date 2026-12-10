import { useState } from 'react'
import { LINK_TYPES } from '../config'
import { linkFromUrl, normalizeUrl } from '../links'
import type { LinkType, Task, TaskLink } from '../types'
import { useDraft } from '../useDraft'
import { updateTask } from '../useTasks'
import { ArrowDown, ArrowUp, Close } from './icons'

export function LinkEditor({ task }: { task: Task }) {
  const edit = (change: (links: TaskLink[]) => TaskLink[]) =>
    updateTask(task, (current) => ({ links: change(current.links) }))
  const [url, setUrl] = useState('')
  const [invalid, setInvalid] = useState(false)

  const change = (index: number, patch: Partial<TaskLink>) =>
    edit((all) => all.map((link, at) => (at === index ? { ...link, ...patch } : link)))

  const move = (index: number, by: -1 | 1) =>
    edit((all) => {
      const links = [...all]
      const [link] = links.splice(index, 1)
      if (link) links.splice(index + by, 0, link)
      return links
    })

  /** Adds the link and reports whether the text was a usable address. */
  const add = (text: string) => {
    const link = linkFromUrl(text)
    if (!link) return false
    edit((all) => [...all, link])
    setUrl('')
    setInvalid(false)
    return true
  }

  return (
    <section aria-label="Links">
      <h3 className="label">Links</h3>
      <ul className="mt-2 grid gap-3 sm:gap-2">
        {task.links.map((link, index) => (
          <LinkItem
            key={index}
            link={link}
            first={index === 0}
            last={index === task.links.length - 1}
            onChange={(patch) => change(index, patch)}
            onMove={(by) => move(index, by)}
            onRemove={() => edit((all) => all.filter((_, at) => at !== index))}
          />
        ))}
        <li>
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              if (url.trim()) setInvalid(!add(url))
            }}
          >
            <input
              className="field flex-1"
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              aria-label="New link address"
              aria-invalid={invalid || undefined}
              placeholder="Paste a link to add it"
              value={url}
              onChange={(event) => {
                setUrl(event.target.value)
                setInvalid(false)
              }}
              onPaste={(event) => {
                // A pasted address is added straight away, its type guessed from the host.
                if (!url && add(event.clipboardData.getData('text'))) event.preventDefault()
              }}
            />
            <button type="submit" className="btn" disabled={!url.trim()}>
              Add
            </button>
          </form>
          {invalid && (
            <p role="alert" className="mt-1 text-xs text-danger">
              That is not a web address.
            </p>
          )}
        </li>
      </ul>
    </section>
  )
}

function LinkItem({
  link,
  first,
  last,
  onChange,
  onMove,
  onRemove,
}: {
  link: TaskLink
  first: boolean
  last: boolean
  onChange: (patch: Partial<TaskLink>) => void
  onMove: (by: -1 | 1) => void
  onRemove: () => void
}) {
  const label = useDraft(link.label, (next) => onChange({ label: next }), {
    parse: (value) => value.trim(),
  })
  const url = useDraft(link.url, (next) => onChange({ url: next }), { parse: normalizeUrl })

  return (
    <li className="grid grid-cols-[6.5rem_1fr] gap-2 sm:grid-cols-[6.5rem_9rem_1fr_auto]">
      <select
        className="field"
        aria-label="Link type"
        value={link.type}
        onChange={(event) => onChange({ type: event.target.value as LinkType })}
      >
        {LINK_TYPES.map((type) => (
          <option key={type}>{type}</option>
        ))}
      </select>
      <input className="field" aria-label="Link label" placeholder="Label" {...label} />
      <input
        className="field col-span-2 sm:col-span-1"
        inputMode="url"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        aria-label="Link address"
        placeholder="https://"
        {...url}
      />
      <div className="col-span-2 flex justify-end sm:col-span-1">
        <button
          type="button"
          className="btn btn-icon"
          aria-label="Move link up"
          disabled={first}
          onClick={() => onMove(-1)}
        >
          <ArrowUp />
        </button>
        <button
          type="button"
          className="btn btn-icon"
          aria-label="Move link down"
          disabled={last}
          onClick={() => onMove(1)}
        >
          <ArrowDown />
        </button>
        <button type="button" className="btn btn-icon" aria-label="Remove link" onClick={onRemove}>
          <Close />
        </button>
      </div>
    </li>
  )
}
