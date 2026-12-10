import { ApiError } from './errors'

export type Env = {
  projectId: string
  apiKey: string
  ownerEmail: string
  /** Set by the Firebase emulators; unset in production. */
  authEmulatorHost?: string
  firestoreEmulatorHost?: string
}

type Session = { token: string; expires: number }

const FAILURE_WINDOW = 10 * 60_000
const FAILURE_LIMIT = 10

async function fingerprint(password: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * Turns the password a caller sent into a Firebase ID token for the owner's
 * account, by signing in exactly as the /work page does. Nothing secret is
 * stored here: a wrong password simply fails to sign in, and every read and
 * write that follows is made as the owner, so firestore.rules still decide.
 */
export function createAuth(env: Env) {
  const endpoint = env.authEmulatorHost
    ? `http://${env.authEmulatorHost}/identitytoolkit.googleapis.com/v1`
    : 'https://identitytoolkit.googleapis.com/v1'

  // Tokens last an hour; keep them (by password hash, never the password) so
  // a run of calls does not sign in every time.
  const sessions = new Map<string, Session>()
  // Recent rejected attempts on this instance, to slow down guessing.
  let failures: number[] = []

  return async function tokenFor(password: string | undefined): Promise<string> {
    if (!password) {
      throw new ApiError(401, 'unauthorized', 'Send the password in the X-Password header.')
    }

    const key = await fingerprint(password)
    const known = sessions.get(key)
    if (known && known.expires > Date.now()) return known.token

    const now = Date.now()
    failures = failures.filter((at) => now - at < FAILURE_WINDOW)
    if (failures.length >= FAILURE_LIMIT) {
      throw new ApiError(429, 'too_many_attempts', 'Too many wrong passwords. Try again later.')
    }

    const response = await fetch(`${endpoint}/accounts:signInWithPassword?key=${env.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // Lets the request through if the web API key is restricted to this site.
      referrer: 'https://afalsani.com/',
      referrerPolicy: 'unsafe-url',
      body: JSON.stringify({ email: env.ownerEmail, password, returnSecureToken: true }),
    }).catch(() => {
      throw new ApiError(502, 'upstream_unavailable', 'Could not reach the sign-in service.')
    })
    const body = (await response.json().catch(() => ({}))) as {
      idToken?: string
      expiresIn?: string
      error?: { message?: string }
    }

    if (response.ok && body.idToken) {
      const lifetime = Number(body.expiresIn ?? 3600) * 1000
      sessions.set(key, { token: body.idToken, expires: Date.now() + lifetime - 5 * 60_000 })
      return body.idToken
    }

    const reason = body.error?.message ?? ''
    if (reason.startsWith('TOO_MANY_ATTEMPTS')) {
      throw new ApiError(429, 'too_many_attempts', 'Too many attempts. Try again later.')
    }
    if (/INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND|MISSING_PASSWORD/.test(reason)) {
      failures.push(Date.now())
      throw new ApiError(401, 'unauthorized', 'Wrong password.')
    }
    throw new ApiError(502, 'upstream_error', 'The sign-in service refused the request.')
  }
}
