import { describe, expect, it } from 'vitest'
import type { Entry } from './entry'
import { goalView, newGoal, type Goal } from './goal'

// Edge cases from manual testing: goals the slider can't show, light lifts, and goals that started before any entry.
// 1-rep entries unless given, so each entry's Estimated 1RM is its weight.
const entry = (day: string, weightKg: number, reps = 1): Entry => ({ id: 0, exerciseId: 1, day, weightKg, reps })
const goal = (values: Partial<Goal> = {}): Goal => ({
  goalKg: 120,
  goalDate: '2027-06-20',
  startDay: '2026-12-01',
  trainingLevel: 'intermediate',
  useTrend: false,
  ...values,
})
const today = '2026-12-20'
// A weighted pull-up: 2.5 kg × 8 reps, an Estimated 1RM of about 3.17 kg.
const pullUp = [entry('2026-12-10', 2.5, 8)]

describe('a goal weight outside where current puts the slider', () => {
  it('stretches the slider up to a goal far above current, as a Backup or a lighter entry can leave it', () => {
    // Current 80 alone runs the slider 80–180 kg.
    expect(goalView(goal({ goalKg: 300 }), [entry('2026-12-10', 80)], today)?.sliders).toMatchObject({ minKg: 80, maxKg: 300 })
  })

  it('stretches the slider down to a goal below current, once a heavier entry passes it', () => {
    // Current 102 alone starts the slider at 100 kg.
    expect(goalView(goal({ goalKg: 97.5 }), [entry('2026-12-10', 102)], today)?.sliders).toMatchObject({ minKg: 97.5 })
  })
})

describe('a light lift', () => {
  it('gets a light default goal, about 15% above current, on a slider that starts near it', () => {
    expect(newGoal(pullUp, today)?.goalKg).toBe(5)
    expect(goalView(goal({ goalKg: 5 }), pullUp, today)?.sliders).toMatchObject({ minKg: 2.5, maxKg: 102.5 })
  })

  it('differs from the forecast when the goal is far above it', () => {
    // 20 kg in 6 months, while the Forecast barely moves from 3.17 kg.
    expect(goalView(goal({ goalKg: 20 }), pullUp, today)?.forecast.differs).toBe(true)
  })
})

describe('a forecast past the end of the goal weight slider', () => {
  // A steep Trend, about 27 kg a month: the forecast passes the slider's 200 kg end within a year.
  const steep = [entry('2026-11-21', 50), entry('2026-12-05', 75), entry('2026-12-19', 100)]

  it('never matches the goal at that end: only the date marker can say when the goal is reached', () => {
    const { forecast } = goalView(goal({ goalKg: 200, goalDate: '2027-12-20', useTrend: true }), steep, today)!
    expect(forecast.reachedKg).toBe(200)
    expect(forecast.differs).toBe(true)
    expect(forecast.markers.kg).toBeUndefined()
    expect(forecast.markers.months).toBe(forecast.monthsToGoal)
  })
})

describe('a goal set before the first entry', () => {
  it('starts the progress line at the first entry, not flat from the start day', () => {
    const entries = [entry('2026-12-05', 102), entry('2026-12-12', 106)]
    const { progress } = goalView(goal(), entries, today)!.chart
    expect(progress.map(({ day, kg }) => [day, kg])).toEqual([
      ['2026-12-05', 102],
      ['2026-12-12', 106],
    ])
  })
})
