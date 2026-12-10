// Security-rules tests for the /work task tracker. Run with `pnpm test:rules`,
// which starts the Firestore emulator around this file.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, before, beforeEach, describe, test } from 'node:test'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
} from 'firebase/firestore'

const OWNER_UID = 'IFwbZtXYkEePHJpRNnDZBPAClvw1'
const task = { title: 'Ship it', status: 'To do', deadlines: [], links: [] }

let env

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-afalsani',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') },
  })
})

after(() => env.cleanup())

beforeEach(async () => {
  await env.clearFirestore()
  // Seed one task, bypassing the rules, so reads have something to find.
  await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'tasks/seed'), task))
})

describe('signed-out visitor', () => {
  const db = () => env.unauthenticatedContext().firestore()

  test('cannot read a task', () => assertFails(getDoc(doc(db(), 'tasks/seed'))))
  test('cannot list tasks', () => assertFails(getDocs(collection(db(), 'tasks'))))
  test('cannot create a task', () => assertFails(setDoc(doc(db(), 'tasks/new'), task)))
  test('cannot edit a task', () =>
    assertFails(updateDoc(doc(db(), 'tasks/seed'), { title: 'Hacked' })))
  test('cannot delete a task', () => assertFails(deleteDoc(doc(db(), 'tasks/seed'))))
})

describe('another signed-in account', () => {
  const db = () => env.authenticatedContext('someone-else').firestore()

  test('cannot read a task', () => assertFails(getDoc(doc(db(), 'tasks/seed'))))
  test('cannot list tasks', () => assertFails(getDocs(collection(db(), 'tasks'))))
  test('cannot create a task', () => assertFails(setDoc(doc(db(), 'tasks/new'), task)))
  test('cannot edit a task', () =>
    assertFails(updateDoc(doc(db(), 'tasks/seed'), { title: 'Hacked' })))
  test('cannot delete a task', () => assertFails(deleteDoc(doc(db(), 'tasks/seed'))))
})

describe('owner', () => {
  const db = () => env.authenticatedContext(OWNER_UID).firestore()

  test('can read a task', async () => {
    const snapshot = await assertSucceeds(getDoc(doc(db(), 'tasks/seed')))
    assert.equal(snapshot.data().title, 'Ship it')
  })
  test('can list tasks', async () => {
    const snapshot = await assertSucceeds(getDocs(collection(db(), 'tasks')))
    assert.equal(snapshot.size, 1)
  })
  test('can create a task', () => assertSucceeds(setDoc(doc(db(), 'tasks/new'), task)))
  test('can edit a task', () =>
    assertSucceeds(updateDoc(doc(db(), 'tasks/seed'), { status: 'Done' })))
  test('can delete a task', () => assertSucceeds(deleteDoc(doc(db(), 'tasks/seed'))))

  test('cannot touch any other collection', async () => {
    await assertFails(setDoc(doc(db(), 'notes/one'), { text: 'hi' }))
    await assertFails(getDoc(doc(db(), 'users/' + OWNER_UID)))
    await assertFails(getDoc(doc(db(), 'tasks/seed/comments/one')))
  })
})
