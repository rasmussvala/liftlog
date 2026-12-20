import { describe, expect, it } from 'vitest'
import type { Entry } from './entry'
import type { Goal } from './goal'
import { editGoalDraft, goalDraftChanged, goalDraftView, openGoalDraft } from './goalDraft'

const entry = (day: string, weightKg: number): Entry => ({ id: 0, exerciseId: 1, day, weightKg, reps: 1 })
const today = '2026-12-19'
const entries = [entry('2026-12-10', 100)]
const rising = [entry('2026-11-21', 100), entry('2026-12-05', 101), entry('2026-12-19', 102)]
const saved: Goal = {
  goalKg: 120,
  goalDate: '2027-06-01',
  startDay: '2026-12-01',
  trainingLevel: 'beginner',
  useTrend: false,
}

describe('goal settings draft', () => {
  it('opens on the Goal being edited, unchanged', () => {
    const draft = openGoalDraft(saved, entries, today)!
    expect(draft.goal).toEqual(saved)
    expect(goalDraftChanged(draft)).toBe(false)
  })

  it('opens a new Goal on the defaults, starting today', () => {
    const draft = openGoalDraft(undefined, entries, today)!
    expect(draft.goal).toMatchObject({ goalKg: 115, goalDate: '2027-06-19', startDay: today, trainingLevel: 'intermediate' })
    expect(goalDraftChanged(draft)).toBe(false)
  })

  it('has nothing to open with no Goal and no entries', () => {
    expect(openGoalDraft(undefined, [], today)).toBeUndefined()
  })

  it('is changed while the goal weight differs from what it opened with', () => {
    const moved = editGoalDraft(openGoalDraft(saved, entries, today)!, { goalKg: 125 }, entries, today)
    expect(moved.goal.goalKg).toBe(125)
    expect(goalDraftChanged(moved)).toBe(true)
    expect(goalDraftChanged(editGoalDraft(moved, { goalKg: 120 }, entries, today))).toBe(false)
  })

  it('is changed by the Training level or the Trend switch', () => {
    const draft = openGoalDraft(saved, rising, today)!
    expect(goalDraftChanged(editGoalDraft(draft, { trainingLevel: 'advanced' }, rising, today))).toBe(true)
    expect(goalDraftChanged(editGoalDraft(draft, { useTrend: true }, rising, today))).toBe(true)
  })

  it('sets the goal date whole months from today as the date slider moves', () => {
    const draft = editGoalDraft(openGoalDraft(saved, entries, today)!, { months: 9 }, entries, today)
    expect(draft.goal.goalDate).toBe('2027-09-19')
    expect(goalDraftChanged(draft)).toBe(true)
  })

  it("only grows the date slider's end while it's open, and starts afresh when reopened", () => {
    const opened = openGoalDraft(saved, entries, today)!
    // 150 kg at the beginner pace is reached in the 35th month, so the end grows to 3 years, and a lighter goal keeps it.
    const heavier = editGoalDraft(opened, { goalKg: 150 }, entries, today)
    const lighter = editGoalDraft(heavier, { goalKg: 120 }, entries, today)
    const ends = [opened, heavier, lighter].map((draft) => goalDraftView(draft, entries, today)?.sliders.maxMonths)
    expect(ends).toEqual([24, 36, 36])
    expect(goalDraftView(openGoalDraft(lighter.goal, entries, today)!, entries, today)?.sliders.maxMonths).toBe(24)
  })

  it('keeps a goal date already passed until the date slider moves', () => {
    const passed = { ...saved, startDay: '2026-01-01', goalDate: '2026-11-01' }
    const draft = openGoalDraft(passed, entries, today)!
    expect(editGoalDraft(draft, { goalKg: 125 }, entries, today).goal.goalDate).toBe('2026-11-01')
    expect(editGoalDraft(draft, { months: 1 }, entries, today).goal.goalDate).toBe('2027-01-19')
  })

  it('resets the rate to Intermediate without a Trend, leaving the rest', () => {
    const draft = editGoalDraft(openGoalDraft(saved, entries, today)!, { resetRate: true, trend: undefined }, entries, today)
    expect(draft.goal).toEqual({ ...saved, trainingLevel: 'intermediate', useTrend: false })
  })

  it('resets the rate to the Trend when there is one, keeping the Training level for the switch', () => {
    const draft = editGoalDraft(openGoalDraft(saved, rising, today)!, { resetRate: true, trend: 2.2 }, rising, today)
    expect(draft.goal).toMatchObject({ trainingLevel: 'beginner', useTrend: true })
  })
})
