import { describe, expect, it } from 'vitest'
import type { Entry } from './entry'
import { withDefaultRate } from './forecast'
import { goalPercent, goalView, newGoal, validateGoal, type Goal } from './goal'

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

  it('shares current out of the goal weight, with the kg still to go', () => {
    // Goal 120, now 105, whatever the start: 87.5% of the way.
    const view = goalView(goal(), [entry('2026-12-01', 100), entry('2026-12-15', 105)], today)
    expect(view?.share).toBeCloseTo(0.875, 5)
    expect(view?.kgToGo).toBe(15)
    expect(view?.reached).toBe(false)
  })

  it('shares current out of the goal from the day the goal is set', () => {
    // Goal 100 with 80 lifted already: 80% there, not 0%.
    const view = goalView(goal({ goalKg: 100 }), [entry('2026-12-01', 80)], today)
    expect(view?.share).toBeCloseTo(0.8, 5)
  })

  it('uses the latest entry even when it went down, below the start too', () => {
    const view = goalView(goal(), [entry('2026-12-01', 100), entry('2026-12-10', 110), entry('2026-12-15', 96)], today)
    expect(view?.current).toBe(96)
    expect(view?.share).toBeCloseTo(0.8, 5)
    expect(view?.kgToGo).toBe(24)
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

  it('is not reached when the goal is below the start and current has dropped under it', () => {
    const view = goalView(goal({ goalKg: 97.5 }), [entry('2026-12-01', 100), entry('2026-12-15', 78)], today)
    expect(view).toMatchObject({ reached: false, kgToGo: 19.5 })
    expect(view?.share).toBeCloseTo(0.8, 5)
  })
})

describe('goalView sliders', () => {
  it('runs the goal weight from current rounded down to 100 kg above that, in 2.5 kg steps', () => {
    expect(goalView(goal(), [entry('2026-12-10', 41)], today)?.sliders).toMatchObject({ minKg: 40, maxKg: 140 })
  })

  it('reaches twice current when that is more', () => {
    expect(goalView(goal(), [entry('2026-12-10', 104)], today)?.sliders).toMatchObject({ minKg: 102.5, maxKg: 210 })
  })

  it('stretches the goal weight slider to reach a goal weight outside it, as a Backup or a new entry can leave it', () => {
    // Current 80 alone runs the slider 80–180 kg; current 102 alone starts it at 100 kg.
    expect(goalView(goal({ goalKg: 300 }), [entry('2026-12-10', 80)], today)?.sliders).toMatchObject({ minKg: 80, maxKg: 300 })
    expect(goalView(goal({ goalKg: 97.5 }), [entry('2026-12-10', 102)], today)?.sliders).toMatchObject({ minKg: 97.5 })
  })

  it('starts the goal weight at one 2.5 kg step at the lowest', () => {
    expect(goalView(goal({ goalKg: 12.5 }), [entry('2026-12-10', 10)], today)?.sliders).toMatchObject({ minKg: 10, maxKg: 110 })
    expect(goalView(goal({ goalKg: 2.5 }), [entry('2026-12-10', 1)], today)?.sliders).toMatchObject({ minKg: 2.5, maxKg: 102.5 })
  })

  it('counts whole months from today to the goal date, at least 1, on a slider of at least 2 years', () => {
    const entries = [entry('2026-12-10', 100)]
    // A goal weight the Forecast reaches in 4 months, so the date slider needs no more than its 2 years.
    const near = { goalKg: 102.5 }
    expect(goalView(goal({ ...near, goalDate: '2027-06-19' }), entries, today)?.sliders).toMatchObject({ months: 6, maxMonths: 24 })
    expect(goalView(goal({ ...near, goalDate: '2026-12-25' }), entries, today)?.sliders).toMatchObject({ months: 1 })
    // A goal date already past.
    expect(goalView(goal({ ...near, goalDate: '2026-10-01' }), entries, today)?.sliders).toMatchObject({ months: 1 })
    // A goal date past 2 years reaches to its whole year.
    expect(goalView(goal({ ...near, goalDate: '2029-12-19' }), entries, today)?.sliders).toMatchObject({ months: 36, maxMonths: 36 })
    expect(goalView(goal({ ...near, goalDate: '2029-06-19' }), entries, today)?.sliders).toMatchObject({ months: 30, maxMonths: 36 })
  })

  it('reaches the date slider past the forecast month, in whole years up to 30', () => {
    const entries = [entry('2026-12-10', 100)]
    // 0.75 kg a month until the forecast rounds to 120 kg (118.75 kg or more): about 85 months, so 8 years.
    expect(goalView(goal({ goalKg: 120 }), entries, today)?.sliders.maxMonths).toBe(96)
    // Past 10 years: 125 kg in the 156th month (13 years), 130 kg in the 281st (about 23½ years).
    expect(goalView(goal({ goalKg: 125 }), entries, today)?.sliders.maxMonths).toBe(156)
    expect(goalView(goal({ goalKg: 130 }), entries, today)?.sliders.maxMonths).toBe(288)
    // Unreachable in 30 years at the advanced pace: the slider runs all 30, to see what they'd reach.
    expect(goalView(goal({ goalKg: 200, trainingLevel: 'advanced' }), entries, today)?.sliders.maxMonths).toBe(360)
  })

  it('marks a goal date before today, with the thumb at 1 month until it moves, even once the goal is reached', () => {
    const entries = [entry('2026-12-10', 100)]
    expect(goalView(goal({ goalDate: '2026-11-01' }), entries, today)?.sliders).toMatchObject({ months: 1, dateBeforeToday: true })
    expect(goalView(goal({ goalKg: 100, goalDate: '2026-12-18' }), entries, today)?.sliders.dateBeforeToday).toBe(true)
    expect(goalView(goal({ goalDate: today }), entries, today)?.sliders.dateBeforeToday).toBe(false)
    expect(goalView(goal(), entries, today)?.sliders.dateBeforeToday).toBe(false)
  })

  it('reaches a goal date past 10 years in whole years', () => {
    const view = goalView(goal({ goalKg: 102.5, goalDate: '2038-12-19' }), [entry('2026-12-10', 100)], today)
    expect(view?.sliders).toMatchObject({ months: 144, maxMonths: 144 })
  })

  it('stops the date slider at 30 years, with its thumb at the end, for a goal date further out', () => {
    // A goal date 32 years out, as an imported Backup could have.
    const view = goalView(goal({ goalKg: 102.5, goalDate: '2058-12-19' }), [entry('2026-12-10', 100)], today)
    expect(view?.sliders).toMatchObject({ months: 360, maxMonths: 360 })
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
    // A weighted pull-up logged as only the added weight: 2.5 kg × 8, about 3.17 kg.
    expect(newGoal([entry('2026-12-10', 2.5, 8)], today)?.goalKg).toBe(5)
  })

  it('stays within the goal weight slider, which starts at 2.5 kg', () => {
    expect(newGoal([entry('2026-12-10', 1)], today)?.goalKg).toBe(2.5)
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

describe('goalView forecast', () => {
  it.each([
    ['beginner', 3],
    ['intermediate', 0.75],
    ['advanced', 0.35],
  ] as const)('gains at the %s pace, a share of current a month', (trainingLevel, kgPerMonth) => {
    const view = goalView(goal({ trainingLevel }), [entry('2026-12-10', 100)], today)
    expect(view?.forecast.kgPerMonth).toBeCloseTo(kgPerMonth, 5)
  })

  it('fits a Trend to the last 12 weeks, in kg a month', () => {
    // Up 1 kg every 14 days: 30.44 / 14 kg a month.
    const entries = [entry('2026-11-21', 100), entry('2026-12-05', 101), entry('2026-12-19', 102)]
    expect(goalView(goal(), entries, today)?.forecast.trend).toBeCloseTo(30.44 / 14, 5)
  })

  it.each([
    ['too few entries', [entry('2026-11-21', 100), entry('2026-12-19', 102)]],
    ['entries spanning under 4 weeks', [entry('2026-11-22', 100), entry('2026-12-05', 101), entry('2026-12-19', 102)]],
    ['a falling line', [entry('2026-11-21', 102), entry('2026-12-05', 101), entry('2026-12-19', 100)]],
    ['a flat line', [entry('2026-11-21', 100), entry('2026-12-05', 100), entry('2026-12-19', 100)]],
    // The first is 84 days before today, just outside the window, so only two are left.
    ['entries outside the last 12 weeks', [entry('2026-09-26', 90), entry('2026-12-05', 101), entry('2026-12-19', 102)]],
  ])('has no Trend with %s', (_, entries) => {
    expect(goalView(goal(), entries, today)?.forecast.trend).toBeUndefined()
  })

  it('counts an entry 83 days back in the Trend', () => {
    const entries = [entry('2026-09-27', 90), entry('2026-12-05', 101), entry('2026-12-19', 102)]
    expect(goalView(goal(), entries, today)?.forecast.trend).toBeGreaterThan(0)
  })

  it('gains at the Trend when the Goal uses it', () => {
    const entries = [entry('2026-11-21', 100), entry('2026-12-05', 101), entry('2026-12-19', 102)]
    const view = goalView(goal({ useTrend: true, trainingLevel: 'beginner' }), entries, today)
    expect(view?.forecast).toMatchObject({ usingTrend: true })
    expect(view?.forecast.kgPerMonth).toBeCloseTo(30.44 / 14, 5)
  })

  it('gains at the Training level when the Goal uses the Trend but there is none left', () => {
    const view = goalView(goal({ useTrend: true, trainingLevel: 'beginner' }), [entry('2026-12-10', 100)], today)
    expect(view?.forecast).toMatchObject({ trend: undefined, usingTrend: false })
    expect(view?.forecast.kgPerMonth).toBeCloseTo(3, 5)
  })

  it('gains at the Training level when there is a Trend but the Goal does not use it', () => {
    const entries = [entry('2026-11-21', 100), entry('2026-12-05', 101), entry('2026-12-19', 102)]
    const view = goalView(goal({ useTrend: false, trainingLevel: 'advanced' }), entries, today)
    expect(view?.forecast.usingTrend).toBe(false)
    expect(view?.forecast.kgPerMonth).toBeCloseTo(102 * 0.0035, 5)
  })

  it('forecasts the weight reached by the goal date, slowing on a log curve, to the nearest 2.5 kg', () => {
    // 3 kg a month for 12 months: 3 × 12 × ln 2 ≈ 25 kg.
    const view = goalView(goal({ trainingLevel: 'beginner', goalDate: '2027-12-19' }), [entry('2026-12-10', 100)], today)
    expect(view?.forecast.reachedKg).toBe(125)
    // 0.75 kg a month for 12 months: ≈ 6.2 kg.
    const slower = goalView(goal({ goalDate: '2027-12-19' }), [entry('2026-12-10', 100)], today)
    expect(slower?.forecast.reachedKg).toBe(105)
  })

  it('differs from a forecast that barely moves, for a light lift with a heavy goal', () => {
    // 20 kg in 6 months, while the Forecast barely moves from 3.17 kg.
    expect(goalView(goal({ goalKg: 20 }), [entry('2026-12-10', 2.5, 8)], today)?.forecast.differs).toBe(true)
  })

  it('forecasts the month the goal weight would be reached', () => {
    // 3 kg a month until the forecast rounds to 120 kg: 18.75 kg takes 12 × (e^(18.75/36) − 1) ≈ 8.2 months, so the 9th.
    const view = goalView(goal({ trainingLevel: 'beginner', goalKg: 120 }), [entry('2026-12-10', 100)], today)
    expect(view?.forecast.monthsToGoal).toBe(9)
  })

  it('has no forecast month once current is at or above the goal weight, so the goal date never differs', () => {
    const entries = [entry('2026-12-01', 90), entry('2026-12-10', 102)]
    // 0.75 kg a month for 6 months: about 104.7 kg, so 105 kg by the goal date.
    const above = goalView(goal({ goalKg: 100, goalDate: '2027-06-19' }), entries, today)
    expect(above?.forecast).toMatchObject({ monthsToGoal: undefined, reachedKg: 105 })
    // At the forecast weight, any goal date matches the forecast.
    for (const goalDate of ['2027-06-19', '2027-01-19', '2028-12-19']) {
      const atForecast = goalView(goal({ goalKg: 100, goalDate }), [entry('2026-12-10', 100)], today)
      expect(atForecast?.forecast.monthsToGoal).toBeUndefined()
    }
    const reachedNow = goalView(goal({ goalKg: 102.5, goalDate: '2027-01-19' }), [entry('2026-12-10', 102.5)], today)
    expect(reachedNow?.forecast).toMatchObject({ monthsToGoal: undefined, reachedKg: 102.5, differs: false })
  })

  it('keeps the date slider at 2 years once the goal weight is reached', () => {
    const view = goalView(goal({ goalKg: 100, goalDate: '2027-06-19' }), [entry('2026-12-10', 102)], today)
    expect(view?.sliders.maxMonths).toBe(24)
  })

  it('has a forecast month and a ▼ for a goal weight past 10 years', () => {
    // 0.75 kg a month, slowing, reaches 125 kg in the 156th month: 13 years.
    const view = goalView(goal({ goalKg: 125 }), [entry('2026-12-10', 100)], today)
    expect(view?.forecast.monthsToGoal).toBe(156)
    expect(view?.forecast.markers.months).toBe(156)
  })

  it('is out of reach, with no forecast month, while the goal weight is ahead and 30 years never get there', () => {
    const entries = [entry('2026-12-10', 100)]
    // 0.35 kg a month can't add 100 kg in 30 years, even with a goal date already passed.
    const far = goalView(goal({ goalKg: 200, trainingLevel: 'advanced' }), entries, today)?.forecast
    expect(far).toMatchObject({ monthsToGoal: undefined, outOfReach: true })
    expect(far?.reachedKg).toBeDefined()
    expect(goalView(goal({ goalKg: 200, trainingLevel: 'advanced', goalDate: '2026-11-01' }), entries, today)?.forecast.outOfReach).toBe(true)
    // In reach in 13 years, and already reached.
    expect(goalView(goal({ goalKg: 125 }), entries, today)?.forecast.outOfReach).toBe(false)
    expect(goalView(goal({ goalKg: 100 }), entries, today)?.forecast.outOfReach).toBe(false)
  })

  it('matches the forecast when the goal weight and month are where the Forecast puts them', () => {
    // 3 kg a month for 9 months: 3 × 12 × ln 1.75 ≈ 20 kg, and 20 kg takes the 9th month.
    const view = goalView(goal({ trainingLevel: 'beginner', goalKg: 120, goalDate: '2027-09-19' }), [entry('2026-12-10', 100)], today)
    expect(view?.forecast).toMatchObject({ reachedKg: 120, monthsToGoal: 9, differs: false })
  })

  it('matches the forecast when only one of the goal weight and month is where the Forecast puts it', () => {
    const entries = [entry('2026-12-10', 100)]
    const beginner = { trainingLevel: 'beginner' } as const
    // Only the weight: 8 months forecast 117.5 kg, though 117.5 kg is reached in month 7.
    const weightOnly = goalView(goal({ ...beginner, goalKg: 117.5, goalDate: '2027-08-19' }), entries, today)?.forecast
    expect(weightOnly).toMatchObject({ reachedKg: 117.5, monthsToGoal: 7, differs: false })
    // Only the month: at 6 kg a month, 202.5 kg is reached in month 1, which forecasts 205 kg.
    const monthOnly = goalView(goal({ ...beginner, goalKg: 202.5, goalDate: '2027-01-19' }), [entry('2026-12-10', 200)], today)
    expect(monthOnly?.forecast).toMatchObject({ reachedKg: 205, monthsToGoal: 1, differs: false })
  })

  it('differs from the forecast when both the goal weight and date do', () => {
    const entries = [entry('2026-12-10', 100)]
    const beginner = { trainingLevel: 'beginner' } as const
    expect(goalView(goal({ ...beginner, goalKg: 122.5, goalDate: '2027-09-19' }), entries, today)?.forecast.differs).toBe(true)
    expect(goalView(goal({ ...beginner, goalKg: 120, goalDate: '2028-12-19' }), entries, today)?.forecast.differs).toBe(true)
    // Out of reach: the weight by the goal date still differs.
    expect(goalView(goal({ goalKg: 200, trainingLevel: 'advanced' }), entries, today)?.forecast.differs).toBe(true)
  })
})

describe('the default rate', () => {
  const rising = [entry('2026-11-21', 100), entry('2026-12-05', 101), entry('2026-12-19', 102)]

  it('is the Trend when there is one, keeping the Training level for the switch to restore', () => {
    const view = goalView(goal({ useTrend: true, trainingLevel: 'advanced' }), rising, today)
    expect(view?.forecast.isDefaultRate).toBe(true)
    expect(goalView(goal({ useTrend: false }), rising, today)?.forecast.isDefaultRate).toBe(false)
    const reset = withDefaultRate(goal({ useTrend: false, trainingLevel: 'advanced' }), view?.forecast.trend)
    expect(reset).toMatchObject({ useTrend: true, trainingLevel: 'advanced' })
  })

  it('is Intermediate without a Trend, even for a Goal saved using the Trend', () => {
    const entries = [entry('2026-12-10', 100)]
    expect(goalView(goal({ trainingLevel: 'intermediate' }), entries, today)?.forecast.isDefaultRate).toBe(true)
    expect(goalView(goal({ trainingLevel: 'intermediate', useTrend: true }), entries, today)?.forecast.isDefaultRate).toBe(true)
    expect(goalView(goal({ trainingLevel: 'beginner' }), entries, today)?.forecast.isDefaultRate).toBe(false)
    const reset = withDefaultRate(goal({ trainingLevel: 'beginner', useTrend: true }), undefined)
    expect(reset).toMatchObject({ trainingLevel: 'intermediate', useTrend: false })
    expect(goalView(reset, entries, today)?.forecast.isDefaultRate).toBe(true)
  })

  it('is what a new Goal uses', () => {
    expect(newGoal(rising, today)).toMatchObject({ trainingLevel: 'intermediate', useTrend: true })
    expect(newGoal([entry('2026-12-10', 100)], today)).toMatchObject({ trainingLevel: 'intermediate', useTrend: false })
  })
})

describe('goalPercent', () => {
  it('rounds down, so a Goal shows 100 only once reached', () => {
    expect(goalPercent(0.875)).toBe(87)
    expect(goalPercent(0.999)).toBe(99)
    expect(goalPercent(1)).toBe(100)
  })

  it("doesn't lose a point to floating-point error: 58 of 200 kg is 29", () => {
    expect(goalPercent(58 / 200)).toBe(29)
    expect(goalPercent(57 / 100)).toBe(57)
  })
})
