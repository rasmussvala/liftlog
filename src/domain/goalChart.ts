// The Goals tab chart's model: the Plan, the Range, progress since the start and the axes, as day numbers and kg.
// Everything apart from pixels. `today` is always passed in.
import { DAYS_PER_MONTH, dayNumber } from './day'
import type { Day } from './entry'
import { planShare } from './gainCurve'
import type { Goal } from './goal'

// Points along the curved Plan and Range.
const CURVE_STEPS = 40
// The Range: half to one and a half times the planned gain, about ±1 SD of how lifters vary (CV ≈ 0.55).
// See docs/research/strength-gain-rates.md.
const RANGE = { low: 0.5, high: 1.5 }
// Labels sit more than this share of the y-axis apart, so they never collide.
const LABEL_CLEARANCE = 0.2
// Round label steps, smallest first: the smallest that fits the axis in at most 3 gaps.
const TICK_STEPS = [2.5, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000]
// The y-axis covers at least this, so a goal at its start weight still has an axis to draw on.
const MIN_SPAN_KG = 2.5

// A point on the chart: a day number (see dayNumber; fractional along the curves) and an Estimated 1RM.
export interface GoalChartPoint {
  dayNumber: number
  kg: number
}

export interface GoalChart {
  // The x-axis, as day numbers: from the start day to the goal date, or to today once that's later.
  start: number
  end: number
  // The y-axis: from the start to the goal weight, stretched to fit any progress outside them.
  lo: number
  hi: number
  // The y-axis labels and their gridlines, lowest first: the goal, the start, and round values well clear of both.
  ticks: number[]
  // From (start day, start) to (goal date, goal weight), rising fastest at first.
  plan: GoalChartPoint[]
  // The Plan's curve at RANGE.low and RANGE.high of its gain, and where each ends at the goal date.
  range: { low: GoalChartPoint[]; high: GoalChartPoint[]; lowEnd: number; highEnd: number }
  // The start on the start day (or on its entry's day, when that's later), then each entry after it up to today,
  // oldest first. The last one is today's dot.
  progress: (GoalChartPoint & { day: Day })[]
}

type Point = { day: Day; estimated1RM: number }

// What the chart draws for a Goal that started at `start`. `points` are the entries' Estimated 1RMs, oldest first.
export function goalChart(
  goal: Pick<Goal, 'goalKg' | 'goalDate' | 'startDay'>,
  start: Point,
  points: readonly Point[],
  today: Day,
): GoalChart {
  // From the start day, or from the first entry when the Goal was set before any (the start is then that entry).
  const firstDay = start.day > goal.startDay ? start.day : goal.startDay
  const progress = [{ day: firstDay, estimated1RM: start.estimated1RM }]
    .concat(points.filter((point) => point.day > firstDay && point.day <= today))
    .map(({ day, estimated1RM }) => ({ day, dayNumber: dayNumber(day), kg: estimated1RM }))
  const kgs = progress.map((point) => point.kg)
  const startNumber = dayNumber(goal.startDay)
  const goalNumber = dayNumber(goal.goalDate)
  const gain = goal.goalKg - start.estimated1RM
  const totalMonths = (goalNumber - startNumber) / DAYS_PER_MONTH
  const curve = (factor: number) =>
    Array.from({ length: CURVE_STEPS + 1 }, (_, step) => {
      const day = startNumber + ((goalNumber - startNumber) * step) / CURVE_STEPS
      const share = planShare((day - startNumber) / DAYS_PER_MONTH, totalMonths)
      return { dayNumber: day, kg: start.estimated1RM + gain * factor * share }
    })
  const lo = Math.min(start.estimated1RM, ...kgs)
  const hi = Math.max(goal.goalKg, ...kgs, lo + MIN_SPAN_KG)
  const low = curve(RANGE.low)
  const high = curve(RANGE.high)
  return {
    start: startNumber,
    end: Math.max(goalNumber, dayNumber(today)),
    lo,
    hi,
    ticks: axisTicks(lo, hi, start.estimated1RM, goal.goalKg),
    plan: curve(1),
    range: { low, high, lowEnd: low.at(-1)!.kg, highEnd: high.at(-1)!.kg },
    progress,
  }
}

// The goal and the start (unless it's too close to the goal), plus round values in the axis clear of both.
function axisTicks(lo: number, hi: number, start: number, goal: number): number[] {
  const clear = (hi - lo) * LABEL_CLEARANCE
  const labels = Math.abs(start - goal) > clear ? [start, goal] : [goal]
  const step = TICK_STEPS.find((s) => (hi - lo) / s <= 3) ?? TICK_STEPS.at(-1)!
  for (let k = Math.ceil(lo / step); k * step <= hi; k++) {
    const tick = k * step
    if (labels.every((label) => Math.abs(tick - label) > clear)) labels.push(tick)
  }
  return labels.toSorted((a, b) => a - b)
}
