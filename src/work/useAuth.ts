import { useEffect, useState } from 'react'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth'
import type { User } from 'firebase/auth'
import { clearIndexedDbPersistence, terminate } from 'firebase/firestore'
import { OWNER_EMAIL } from './config'
import { auth, db } from './firebase'

/** `undefined` while the saved session is being restored, then the user or null. */
export function useAuth() {
  const [user, setUser] = useState<User | null | undefined>(undefined)
  useEffect(() => onAuthStateChanged(auth, setUser), [])
  return user
}

/** Resolves on success; otherwise rejects with a message fit to show. */
export async function signIn(password: string) {
  try {
    await signInWithEmailAndPassword(auth, OWNER_EMAIL, password)
  } catch (error) {
    const code = (error as { code?: string }).code ?? ''
    if (code === 'auth/too-many-requests') throw new Error('Too many attempts. Try again later.')
    if (code === 'auth/network-request-failed') throw new Error('No connection.')
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found' ||
      code === 'auth/missing-password'
    ) {
      throw new Error('Wrong password.')
    }
    throw new Error('Could not sign in.')
  }
}

/**
 * Ends the session and wipes the tasks cached on this device, so nothing can
 * be read from it afterwards. Changes that have not synced yet are discarded;
 * the page asks first when there are any.
 */
export async function signOut() {
  await firebaseSignOut(auth)
  try {
    await terminate(db)
    await clearIndexedDbPersistence(db)
  } catch {
    // Another tab still has the cache open; it is cleared when that tab signs out.
  }
  window.location.reload()
}
