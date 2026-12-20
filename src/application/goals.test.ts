import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { createDexieLogbookStore } from '../adapters/dexie/dexieLogbookStore'
import { deleteEntry } from './entries'
import { deleteExercise } from './exercises'
import { exerciseGoal, removeGoal, saveGoal } from './goals'

// A fresh database per test, seeded with the six starter exercises.
const freshStore = () => createDexieLogbookStore(`test-${crypto.randomUUID()}`)
const today = '2026-12-19'
const values = { goalKg: 120, goalDate: '2027-06-19', trainingLevel: 'intermediate', useTrend: false } as const

// A store whose first exercise (Squat) has 1-rep entries, so each Estimated 1RM is the weight.
async function squatWithEntries(entries: [day: string, weightKg: number][]) {
  const store = freshStore()
  const [squat] = await store.listExercises()
  for (const [day, weightKg] of entries) await store.addEntry({ exerciseId: squat.id, day, weightKg, reps: 1 })
  return { store, squat }
}

describe('saveGoal', () => {
  it('stores a new Goal starting today, and reads it back with its view', async () => {
    const { store, squat } = await squatWithEntries([['2026-12-01', 100], ['2026-12-15', 105]])

    const saved = await saveGoal(store, squat.id, values, today)

    expect(saved).toEqual({ ...values, startDay: today })
    const read = await exerciseGoal(store, squat.id, today)
    if (typeof read === 'string') throw new Error(`expected a Goal, got ${read}`)
    expect(read.goal).toEqual(saved)
    // Started today, from the latest entry on or before today; already 105 of 120 kg there.
    expect(read.view).toMatchObject({ start: { day: '2026-12-15', estimated1RM: 105 }, current: 105, share: 0.875 })
  })
})

describe('editing a Goal', () => {
  it('keeps its start day when the goal weight and date change', async () => {
    const { store, squat } = await squatWithEntries([['2026-12-01', 100]])
    await saveGoal(store, squat.id, values, '2026-12-01')

    const edited = await saveGoal(store, squat.id, { ...values, goalKg: 130, goalDate: '2027-12-01' }, today)

    expect(edited).toEqual({ ...values, goalKg: 130, goalDate: '2027-12-01', startDay: '2026-12-01' })
    expect(await store.getGoal(squat.id)).toEqual(edited)
  })

  it('keeps one Goal per exercise', async () => {
    const { store, squat } = await squatWithEntries([['2026-12-01', 100]])
    const [, bench] = await store.listExercises()
    await store.addEntry({ exerciseId: bench.id, day: '2026-12-01', weightKg: 80, reps: 1 })
    await saveGoal(store, squat.id, values, today)
    await saveGoal(store, squat.id, { ...values, goalKg: 125 }, today)
    await saveGoal(store, bench.id, { ...values, goalKg: 92.5 }, today)

    expect((await store.getGoal(squat.id))?.goalKg).toBe(125)
    expect((await store.getGoal(bench.id))?.goalKg).toBe(92.5)
  })
})

describe('refusing a Goal', () => {
  it('refuses an exercise with no entries, and stores nothing', async () => {
    const { store, squat } = await squatWithEntries([])
    await expect(saveGoal(store, squat.id, values, today)).rejects.toThrow(RangeError)
    expect(await store.getGoal(squat.id)).toBeUndefined()
  })

  it('refuses an unknown exercise', async () => {
    await expect(saveGoal(freshStore(), 999, values, today)).rejects.toThrow(RangeError)
  })

  it('refuses a Goal validateGoal would not accept', async () => {
    const { store, squat } = await squatWithEntries([['2026-12-01', 100]])
    await expect(saveGoal(store, squat.id, { ...values, goalKg: 121 }, today)).rejects.toThrow(RangeError)
    await expect(saveGoal(store, squat.id, { ...values, goalDate: today }, today)).rejects.toThrow(RangeError)
    expect(await store.getGoal(squat.id)).toBeUndefined()
  })
})

describe('removeGoal', () => {
  it('removes the Goal, so setting a new one starts from today', async () => {
    const { store, squat } = await squatWithEntries([['2026-12-01', 100]])
    await saveGoal(store, squat.id, values, '2026-12-01')

    await removeGoal(store, squat.id)
    expect(await exerciseGoal(store, squat.id, today)).toBe('no-goal')

    expect((await saveGoal(store, squat.id, values, today)).startDay).toBe(today)
  })
})

describe('the Goal and its entries', () => {
  it('moves the start when the entry it started from is deleted, and keeps the Goal with no entries left', async () => {
    const { store, squat } = await squatWithEntries([['2026-12-01', 100], ['2026-12-10', 104]])
    await saveGoal(store, squat.id, values, '2026-12-05')
    const [first, second] = await store.listEntries(squat.id)

    await deleteEntry(store, first.id)
    const moved = await exerciseGoal(store, squat.id, today)
    if (typeof moved === 'string') throw new Error(`expected a Goal, got ${moved}`)
    expect(moved.view?.start).toEqual({ day: '2026-12-10', estimated1RM: 104 })

    await deleteEntry(store, second.id)
    const empty = await exerciseGoal(store, squat.id, today)
    if (typeof empty === 'string') throw new Error(`expected a Goal, got ${empty}`)
    expect(empty).toEqual({ goal: { ...values, startDay: '2026-12-05' }, view: undefined })
  })

  it('follows an edit to the entry it started from', async () => {
    const { store, squat } = await squatWithEntries([['2026-12-01', 100]])
    await saveGoal(store, squat.id, values, today)
    const [first] = await store.listEntries(squat.id)

    await store.updateEntry(first.id, { weightKg: 95, reps: 1 })

    const read = await exerciseGoal(store, squat.id, today)
    if (typeof read === 'string') throw new Error(`expected a Goal, got ${read}`)
    expect(read.view?.start).toEqual({ day: '2026-12-01', estimated1RM: 95 })
  })

  it('is deleted with its exercise', async () => {
    const { store, squat } = await squatWithEntries([['2026-12-01', 100]])
    await saveGoal(store, squat.id, values, today)

    await deleteExercise(store, squat.id)

    expect(await store.getGoal(squat.id)).toBeUndefined()
  })
})

describe('exerciseGoal', () => {
  it('is no-goal for an exercise without one', async () => {
    const { store, squat } = await squatWithEntries([['2026-12-01', 100]])
    expect(await exerciseGoal(store, squat.id, today)).toBe('no-goal')
  })

  it('is not-found for an unknown exercise', async () => {
    expect(await exerciseGoal(freshStore(), 999, today)).toBe('not-found')
  })
})
