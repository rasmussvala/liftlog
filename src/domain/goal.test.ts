import { describe, expect, it } from 'vitest'
import type { Entry } from './entry'
import { goalView, newGoal, validateGoal, type Goal } from './goal'

// 1-rep entries, so each entry's Estimated 1RM is its weight.
const entry = (day: string, weightKg: number, reps = 1): Entry => ({ id: 0, exerciseId: 1, day, weightKg, reps })
const goal = (values: Partial<Goal> = {}): Goal => ({
  goalKg: 120,
  goalDate: '2027-06-01',
  startDay: '2026-12-01',
  trainingLevel: 'intermediate',
  useTrend: false,
  ...values,
})
const today = '2026-12-19'

describe('goalView', () => {
  it('is undefined with no entries', () => {
    expect(goalView(goal(), [], today)).toBeUndefined()
  })

  it('starts from the latest entry on or before the start day, and is currently at the latest entry', () => {
    // Out of day order on purpose.
    const entries = [entry('2026-12-10', 104), entry('2026-11-20', 98), entry('2026-12-01', 100), entry('2026-11-01', 90)]
    const view = goalView(goal(), entries, today)
    expect(view?.start).toEqual({ day: '2026-12-01', estimated1RM: 100 })
    expect(view?.current).toBe(104)
  })

  it('works the start out with the Epley formula', () => {
    const view = goalView(goal(), [entry('2026-11-30', 90, 10), entry('2026-12-05', 100, 1)], today)
    expect(view?.start.estimated1RM).toBeCloseTo(120, 5)
  })

  it('falls back to the earliest entry when none is on or before the start day', () => {
    const entries = [entry('2026-12-12', 106), entry('2026-12-05', 102)]
    expect(goalView(goal(), entries, today)?.start).toEqual({ day: '2026-12-05', estimated1RM: 102 })
  })

  it('shares the way from the start to the goal, with the kg still to go', () => {
    // Start 100, goal 120, now 105: a quarter of the way.
    const view = goalView(goal(), [entry('2026-12-01', 100), entry('2026-12-15', 105)], today)
    expect(view?.share).toBeCloseTo(0.25, 5)
    expect(view?.kgToGo).toBe(15)
    expect(view?.reached).toBe(false)
  })

  it('uses the latest entry even when it went down, and clamps below the start to 0', () => {
    const view = goalView(goal(), [entry('2026-12-01', 100), entry('2026-12-10', 110), entry('2026-12-15', 95)], today)
    expect(view?.current).toBe(95)
    expect(view?.share).toBe(0)
    expect(view?.kgToGo).toBe(25)
  })

  it('is reached at the goal weight', () => {
    const view = goalView(goal(), [entry('2026-12-01', 100), entry('2026-12-15', 120)], today)
    expect(view).toMatchObject({ share: 1, kgToGo: 0, reached: true })
  })

  it('is reached above the goal weight, clamped to 1', () => {
    const view = goalView(goal(), [entry('2026-12-01', 100), entry('2026-12-15', 125)], today)
    expect(view).toMatchObject({ share: 1, kgToGo: 0, reached: true })
  })

  it('is reached from the start when the goal is at or below it', () => {
    expect(goalView(goal({ goalKg: 100 }), [entry('2026-12-01', 100)], today)).toMatchObject({ share: 1, reached: true })
    expect(goalView(goal({ goalKg: 97.5 }), [entry('2026-12-01', 100)], today)).toMatchObject({ share: 1, reached: true })
  })

  it('has no share yet when the goal is below the start and current has dropped under it', () => {
    const view = goalView(goal({ goalKg: 97.5 }), [entry('2026-12-01', 100), entry('2026-12-15', 95)], today)
    expect(view).toMatchObject({ share: 0, reached: false, kgToGo: 2.5 })
  })
})

describe('goalView sliders', () => {
  it('runs the goal weight from current rounded down to 100 kg above that, in 2.5 kg steps', () => {
    expect(goalView(goal(), [entry('2026-12-10', 41)], today)?.sliders).toMatchObject({ minKg: 40, maxKg: 140 })
  })

  it('reaches twice current when that is more', () => {
    expect(goalView(goal(), [entry('2026-12-10', 104)], today)?.sliders).toMatchObject({ minKg: 102.5, maxKg: 210 })
  })

  it('starts the goal weight at 20 kg at the lowest', () => {
    expect(goalView(goal(), [entry('2026-12-10', 10)], today)?.sliders).toMatchObject({ minKg: 20, maxKg: 120 })
  })

  it('counts whole months from today to the goal date, at least 1, on a slider of at least 2 years', () => {
    const entries = [entry('2026-12-10', 100)]
    expect(goalView(goal({ goalDate: '2027-06-19' }), entries, today)?.sliders).toMatchObject({ months: 6, maxMonths: 24 })
    expect(goalView(goal({ goalDate: '2026-12-25' }), entries, today)?.sliders).toMatchObject({ months: 1 })
    // A goal date already past.
    expect(goalView(goal({ goalDate: '2026-10-01' }), entries, today)?.sliders).toMatchObject({ months: 1 })
    expect(goalView(goal({ goalDate: '2029-12-19' }), entries, today)?.sliders).toMatchObject({ months: 36, maxMonths: 36 })
  })
})

describe('newGoal', () => {
  it('is undefined with no entries', () => {
    expect(newGoal([], today)).toBeUndefined()
  })

  it('aims about 15% above current, rounded up to 2.5 kg, 6 months from today, starting today', () => {
    // Current 104 (the latest entry): 119.6 rounds up to 120.
    expect(newGoal([entry('2026-12-01', 110), entry('2026-12-10', 104)], today)).toEqual({
      goalKg: 120,
      goalDate: '2027-06-19',
      startDay: today,
      trainingLevel: 'intermediate',
      useTrend: false,
    })
  })

  it('has no 100 kg floor, so a light lift gets a light goal', () => {
    expect(newGoal([entry('2026-12-10', 30)], today)?.goalKg).toBe(35)
  })

  it('stays within the goal weight slider, which starts at 20 kg', () => {
    expect(newGoal([entry('2026-12-10', 10)], today)?.goalKg).toBe(20)
  })

  it('lands on the last day of a shorter month', () => {
    expect(newGoal([entry('2026-08-01', 100)], '2026-08-31')?.goalDate).toBe('2027-02-28')
  })
})

describe('validateGoal', () => {
  it('accepts a Goal with a goal weight in 2.5 kg steps and a goal date after its start', () => {
    expect(validateGoal(goal())).toBeUndefined()
    expect(validateGoal(goal({ goalKg: 102.5, trainingLevel: 'beginner', useTrend: true }))).toBeUndefined()
    // A goal date already past is still a Goal: the user decides what to do with it.
    expect(validateGoal(goal({ startDay: '2025-01-01', goalDate: '2025-06-01' }))).toBeUndefined()
  })

  it.each([
    [{ goalKg: 101 }, 'goal-not-a-step'],
    [{ goalKg: 0 }, 'goal-not-a-step'],
    [{ goalKg: -2.5 }, 'goal-not-a-step'],
    [{ goalKg: Number.NaN }, 'goal-not-a-step'],
    [{ goalKg: 3000 }, 'goal-too-heavy'],
    [{ goalDate: '2027-02-30' }, 'bad-day'],
    [{ startDay: '1 Dec 2026' }, 'bad-day'],
    [{ goalDate: '2026-12-01' }, 'date-not-after-start'],
    [{ goalDate: '2026-11-01' }, 'date-not-after-start'],
    [{ trainingLevel: 'elite' }, 'bad-training-level'],
    [{ useTrend: 'yes' }, 'bad-use-trend'],
  ])('refuses %o as %s', (values, problem) => {
    expect(validateGoal(goal(values as Partial<Goal>))).toBe(problem)
  })
})
