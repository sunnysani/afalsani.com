import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { signIn } from '../useAuth'

/** The whole signed-out page: one password field. Enter submits. */
export function SignIn() {
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)

  // The field is disabled while signing in, which drops focus; give it back.
  useEffect(() => {
    if (!busy) input.current?.focus()
  }, [busy])

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!password || busy) return
    setBusy(true)
    setError('')
    try {
      await signIn(password)
    } catch (failure) {
      setError((failure as Error).message)
      setPassword('')
      setBusy(false)
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center px-6">
      <form onSubmit={submit} className="w-full max-w-xs">
        <input
          ref={input}
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-label="Password"
          aria-invalid={error ? true : undefined}
          aria-describedby="sign-in-error"
          autoComplete="current-password"
          disabled={busy}
          enterKeyHint="go"
          className="field w-full text-center"
        />
        <p id="sign-in-error" role="alert" className="mt-3 min-h-5 text-center text-sm text-danger">
          {error}
        </p>
      </form>
    </main>
  )
}
