/**
 * Settings for the private task tracker at /work. Like the rest of the site's
 * content (src/data, src/seo.ts), configuration lives in a typed module.
 *
 * The Firebase web config is an identifier, not a secret: it ships to every
 * browser that opens /work. Access is enforced by firestore.rules, which only
 * admit the owner's account.
 */
export const firebaseConfig = {
  apiKey: 'AIzaSyCdqLp_VYmJL-hyoaKg6Sgy7mChB0aK9tM',
  authDomain: 'afalsani-69717.firebaseapp.com',
  projectId: 'afalsani-69717',
  storageBucket: 'afalsani-69717.firebasestorage.app',
  messagingSenderId: '397232498679',
  appId: '1:397232498679:web:8b49135c9a1241e793f0f2',
  measurementId: 'G-538MBNQDMN',
}

/** The only account. Used for sign-in; never rendered. */
export const OWNER_EMAIL = 'naufal.sani2001@gmail.com'

/** "Today" and every deadline are read in this zone, wherever the device is. */
export const TIME_ZONE = 'Asia/Jakarta'

export const STATUSES = ['To do', 'In progress', 'In review', 'Blocked', 'Done'] as const
export const DONE = 'Done'

export const LINK_TYPES = ['PRD', 'TD', 'Jira', 'MR', 'Figma', 'Doc', 'Other'] as const

/** Firestore collection holding the tasks. */
export const TASKS = 'tasks'

/**
 * Local development against the Firebase emulators (`pnpm emulators`), with a
 * throwaway demo project so nothing can reach the real one.
 */
export const USE_EMULATORS = import.meta.env.VITE_FIREBASE_EMULATORS === '1'
export const EMULATOR_PROJECT = 'demo-afalsani'
