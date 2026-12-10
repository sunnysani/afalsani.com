// The tasks API for https://afalsani.com/work, served as one HTTPS function.
//
// All of the behaviour lives in lib/api.js, which is built from src/work/api
// (`npm run build:api` in the repo root; `firebase deploy` runs it first).
// This file only connects it to Cloud Functions.
import { onRequest } from 'firebase-functions/v2/https'
import { createApi } from './lib/api.js'

// When run under the Firebase emulators these point at the local Auth and
// Firestore emulators and a demo project; in production they are unset.
const emulated = Boolean(process.env.FUNCTIONS_EMULATOR)
const handle = createApi({
  projectId: emulated ? process.env.GCLOUD_PROJECT : undefined,
  authEmulatorHost: emulated ? process.env.FIREBASE_AUTH_EMULATOR_HOST : undefined,
  firestoreEmulatorHost: emulated ? process.env.FIRESTORE_EMULATOR_HOST : undefined,
})

export const api = onRequest(
  {
    region: 'asia-southeast1',
    // Anyone may call it; the password header is what lets a request in.
    invoker: 'public',
    maxInstances: 2,
    memory: '256MiB',
    timeoutSeconds: 30,
  },
  async (request, response) => {
    const result = await handle({
      method: request.method,
      path: request.path,
      query: request.query,
      headers: request.headers,
      // Callers often forget the JSON content type (curl -d sends a form type),
      // so anything not already parsed as JSON is handed over as raw bytes.
      body: request.is('application/json') ? request.body : request.rawBody,
    })
    response.status(result.status).set('Cache-Control', 'no-store')
    if (result.body === undefined) response.end()
    else response.json(result.body)
  },
)
