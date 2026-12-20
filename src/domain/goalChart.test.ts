import { describe, expect, it } from 'vitest'
import type { Entry } from './entry'
import { goalView, type Goal } from './goal'
import { dayNumber } from './day'

// 1-rep entries, so each entry's Estimated 1RM is its weight.
const entry = (day: string, weightKg: number): Entry => ({ id: 0, exerciseId: 1, day, weightKg, reps: 1 })
// Starts at 100 on 2026-12-01 and aims for 120 by 2027-06-01.
const goal = (values: Partial<Goal> = {}): Goal => ({
  goalKg: 120,
  goalDate: '2027-06-01',
  startDay: '2026-12-01',
  trainingLevel: 'intermediate',
  useTrend: false,
  ...values,
})
const today = '2026-12-19'
const chartFor = (entries: Entry[], values: Partial<Goal> = {}, on = today) => goalView(goal(values), entries, on)!.chart

describe('goal chart', () => {
  it('runs the Plan from the bottom-left corner (start) to the top-right corner (goal)', () => {
    const chart = chartFor([entry('2026-12-01', 100), entry('2026-12-15', 104)])
    expect(chart.start).toBe(dayNumber('2026-12-01'))
    expect(chart.end).toBe(dayNumber('2027-06-01'))
    expect(chart.lo).toBe(100)
    expect(chart.hi).toBe(120)
    expect(chart.plan[0]).toEqual({ dayNumber: chart.start, kg: chart.lo })
    expect(chart.plan.at(-1)).toEqual({ dayNumber: chart.end, kg: chart.hi })
  })

  it('curves the Plan: more than half the gain by half the time, rising slower each step', () => {
    const { plan } = chartFor([entry('2026-12-01', 100)])
    const middle = plan[(plan.length - 1) / 2]
    expect(middle.kg).toBeGreaterThan(110)
    expect(middle.kg).toBeLessThan(120)
    const steps = plan.slice(1).map((point, i) => point.kg - plan[i].kg)
    expect(steps.every((step, i) => i === 0 || step < steps[i - 1])).toBe(true)
  })

  it('draws the Range at half and one and a half times the planned gain', () => {
    const { plan, range } = chartFor([entry('2026-12-01', 100)])
    // Start 100, goal 120: a planned gain of 20 kg, so the Range ends at 110 and 130.
    expect(range.lowEnd).toBe(110)
    expect(range.highEnd).toBe(130)
    expect(range.low[0]).toEqual({ dayNumber: dayNumber('2026-12-01'), kg: 100 })
    expect(range.high.at(-1)).toEqual({ dayNumber: dayNumber('2027-06-01'), kg: 130 })
    // Along the way it's the Plan's gain, halved and one and a half times.
    const middle = (plan.length - 1) / 2
    expect(range.low[middle].kg - 100).toBeCloseTo((plan[middle].kg - 100) * 0.5, 9)
    expect(range.high[middle].kg - 100).toBeCloseTo((plan[middle].kg - 100) * 1.5, 9)
  })

  it('plots progress from the start, then each entry after the start day, oldest first', () => {
    // Out of day order on purpose. The 2026-11-20 entry is before the start, so it isn't drawn.
    const entries = [entry('2026-12-15', 106), entry('2026-11-20', 95), entry('2026-12-08', 103), entry('2026-11-28', 100)]
    expect(chartFor(entries).progress).toEqual([
      { day: '2026-12-01', dayNumber: dayNumber('2026-12-01'), kg: 100 },
      { day: '2026-12-08', dayNumber: dayNumber('2026-12-08'), kg: 103 },
      { day: '2026-12-15', dayNumber: dayNumber('2026-12-15'), kg: 106 },
    ])
  })

  it('plots progress from the first entry, not flat from the start day, for a Goal set before any', () => {
    const { progress } = chartFor([entry('2026-12-05', 102), entry('2026-12-12', 106)])
    expect(progress.map(({ day, kg }) => [day, kg])).toEqual([
      ['2026-12-05', 102],
      ['2026-12-12', 106],
    ])
  })

  it('stretches the y-axis to fit progress above the goal or below the start', () => {
    const above = chartFor([entry('2026-12-01', 100), entry('2026-12-15', 126)])
    expect([above.lo, above.hi]).toEqual([100, 126])
    const below = chartFor([entry('2026-12-01', 100), entry('2026-12-15', 92)])
    expect([below.lo, below.hi]).toEqual([92, 120])
  })

  it('extends the x-axis to today once the goal date has passed, with the Plan still ending at the goal date', () => {
    const later = '2027-08-10'
    const chart = chartFor([entry('2026-12-01', 100), entry('2027-08-01', 112)], {}, later)
    expect(chart.end).toBe(dayNumber(later))
    expect(chart.plan.at(-1)).toEqual({ dayNumber: dayNumber('2027-06-01'), kg: 120 })
    expect(chart.progress.at(-1)?.day).toBe('2027-08-01')
  })

  it('still gives the y-axis some height for a goal at the start weight', () => {
    const chart = chartFor([entry('2026-12-01', 100)], { goalKg: 100 })
    expect(chart.hi - chart.lo).toBeGreaterThan(0)
    expect(chart.ticks).toContain(100)
  })
})

describe('goal chart y-axis labels', () => {
  it('labels the start, the goal and a round value between them', () => {
    expect(chartFor([entry('2026-12-01', 100)]).ticks).toEqual([100, 110, 120])
  })

  it('leaves out round values within 20% of the span of the start or the goal', () => {
    // Span 12.5, so round values need to be more than 2.5 kg from both: 110 is exactly 2.5 below the goal.
    expect(chartFor([entry('2026-12-01', 100)], { goalKg: 112.5 }).ticks).toEqual([100, 105, 112.5])
  })

  it('labels the start and the goal, not the edges, when progress stretches the axis', () => {
    const chart = chartFor([entry('2026-12-01', 100), entry('2026-12-15', 92)])
    expect(chart.lo).toBe(92)
    expect(chart.ticks).toEqual([100, 110, 120])
  })

  it('never puts two labels within 20% of the span of each other', () => {
    const cases: [number, number[], Partial<Goal>][] = [
      [100, [], { goalKg: 102.5 }],
      [100, [60], { goalKg: 102.5 }],
      [100, [180], { goalKg: 110 }],
      [80, [70, 85], { goalKg: 250 }],
      [41.5, [44], { goalKg: 47.5 }],
      [300, [], { goalKg: 1200 }],
    ]
    for (const [start, later, values] of cases) {
      const entries = [entry('2026-12-01', start), ...later.map((kg, i) => entry(`2026-12-1${i}`, kg))]
      const { lo, hi, ticks } = chartFor(entries, values)
      expect(ticks).toContain(values.goalKg)
      for (const tick of ticks) {
        expect(tick).toBeGreaterThanOrEqual(lo)
        expect(tick).toBeLessThanOrEqual(hi)
      }
      const gaps = ticks.slice(1).map((tick, i) => tick - ticks[i])
      for (const gap of gaps) expect(gap, `${ticks}`).toBeGreaterThan((hi - lo) * 0.2)
    }
  })
})

describe('goal date passed', () => {
  const entries = [entry('2026-12-01', 100), entry('2027-05-20', 112)]

  it('has not passed up to and on the goal date', () => {
    expect(goalView(goal(), entries, '2027-06-01')?.datePassed).toBe(false)
  })

  it('has passed the day after the goal date, while the goal is not reached', () => {
    expect(goalView(goal(), entries, '2027-06-02')?.datePassed).toBe(true)
  })

  it('has not passed once the goal is reached', () => {
    expect(goalView(goal(), [...entries, entry('2027-05-30', 121)], '2027-07-01')?.datePassed).toBe(false)
  })
})
