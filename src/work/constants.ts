/**
 * Plain constants shared by the tracker page, the tasks API and its docs.
 * Kept free of anything browser- or Vite-specific so every one of them can
 * import it.
 */

/** "Today" and every deadline are read in this zone, wherever the device is. */
export const TIME_ZONE = 'Asia/Jakarta'

export const STATUSES = ['To do', 'In progress', 'In review', 'Blocked', 'Done'] as const
export const DONE = 'Done'

export const LINK_TYPES = ['PRD', 'TD', 'Jira', 'MR', 'Figma', 'Doc', 'Other'] as const

/** Firestore collection holding the tasks. */
export const TASKS = 'tasks'

/** Where the tasks API (the Cloud Function in functions/) is served. */
export const API_REGION = 'asia-southeast1'
export const API_URL = `https://${API_REGION}-afalsani-69717.cloudfunctions.net/api`

/** Where its documentation is published. */
export const API_DOCS_PATH = '/work/api/'
export const API_DOCS_URL = `https://afalsani.com${API_DOCS_PATH}`
