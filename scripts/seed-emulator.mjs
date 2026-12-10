// Creates the owner's account in the local Auth emulator, with the same UID
// the security rules expect, so /work can be signed in to during development.
// It only ever talks to the emulator on this machine, never the real project.
//
//   pnpm emulators        (in one terminal)
//   pnpm emulators:seed   (once the emulators are up)
//   pnpm dev:emulators    then open http://localhost:5173/work
import { readFile } from 'node:fs/promises'

const PROJECT = 'demo-afalsani'
// Local development only. The real password exists only in Firebase Auth.
const PASSWORD = process.env.WORK_EMULATOR_PASSWORD ?? 'emulator-only'

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8')
const email = (await read('src/work/config.ts')).match(/OWNER_EMAIL = '([^']+)'/)?.[1]
const uid = (await read('firestore.rules')).match(/request\.auth\.uid == '([^']+)'/)?.[1]
if (!email || !uid) throw new Error('Could not read the owner email or UID from the repo.')

const response = await fetch(
  `http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts`,
  {
    method: 'POST',
    // "owner" is the emulator's built-in admin token.
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ localId: uid, email, password: PASSWORD, emailVerified: true }),
  },
)
const body = await response.json()

if (response.ok) console.log('Emulator owner account created.')
else if (body.error?.message?.includes('DUPLICATE')) console.log('Emulator owner account already exists.')
else throw new Error(`Auth emulator said: ${JSON.stringify(body.error ?? body)}`)
