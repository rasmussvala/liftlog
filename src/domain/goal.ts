// Goals: an Estimated 1RM to reach on one exercise by a goal date (GLOSSARY.md).
import { isCalendarDay, type Day, type Entry } from './entry'
import { FORECAST_MAX_MONTHS, goalForecast, trendKgPerMonth, withDefaultRate, type Forecast } from './forecast'
import { goalChart, type GoalChart } from './goalChart'
import { currentEstimate, estimate1RM } from './progress'

export type TrainingLevel = 'beginner' | 'intermediate' | 'advanced'
export const TRAINING_LEVELS: readonly TrainingLevel[] = ['beginner', 'intermediate', 'advanced']

// What's stored for a Goal. The starting Estimated 1RM isn't: it's worked out from the entries (ADR 0002).
export interface Goal {
  goalKg: number
  goalDate: Day
  // The day it was set. Editing never changes it.
  startDay: Day
  trainingLevel: TrainingLevel
  // Base the Forecast on the Trend instead of the Training level. trainingLevel is kept, so turning it off restores it.
  useTrend: boolean
}

// Goal weights are whole steps of this, as the goal weight slider moves.
export const GOAL_STEP_KG = 2.5
// Above any goal weight slider's end: twice the heaviest Estimated 1RM an entry can give (999.99 kg × 12 reps ≈ 1400 kg).
const GOAL_LIMIT_KG = 3000
// A new Goal aims this share above the current Estimated 1RM, this many months from today.
const DEFAULT_GAIN = 0.15
const DEFAULT_MONTHS = 6
// The goal weight slider never starts below this.
const MIN_GOAL_KG = 20
// The goal date slider reaches at least this far, in whole years past the Forecast: 10 years when it's out of reach.
const MIN_SLIDER_MONTHS = 24

export interface GoalView {
  // Where the Goal started: the latest entry on or before startDay, or the earliest entry if there's none.
  start: { day: Day; estimated1RM: number }
  // The latest entry's Estimated 1RM, the one Targets use.
  current: number
  // How far from the start to the goal, 0–1. It goes down when the latest entry does.
  share: number
  // Current is at or above the goal weight.
  reached: boolean
  // Goal weight minus current, never below 0.
  kgToGo: number
  // Today is after the goal date and the goal isn't reached.
  datePassed: boolean
  // Goal settings' sliders. The goal weight's bounds depend only on current, so they stay put as the thumb moves.
  sliders: {
    minKg: number
    maxKg: number
    // Whole months from today to the goal date, at least 1: where the date slider's thumb sits.
    months: number
    maxMonths: number
  }
  forecast: Forecast
  // The Goals tab's chart: the Plan, the Range and progress since the start.
  chart: GoalChart
}

export type GoalProblem =
  | 'goal-not-a-step'
  | 'goal-too-heavy'
  | 'bad-day'
  | 'date-not-after-start'
  | 'bad-training-level'
  | 'bad-use-trend'

// Checks a Goal's values, as they could come from a file: a goal weight above 0 in 2.5 kg steps, real calendar days,
// a goal date after the start, a known Training level. Doesn't check against the entries. Problems are codes.
export function validateGoal(goal: Goal): GoalProblem | undefined {
  const { goalKg, goalDate, startDay, trainingLevel, useTrend } = goal
  if (typeof goalKg !== 'number' || !(goalKg > 0) || !isStep(goalKg)) return 'goal-not-a-step'
  if (goalKg >= GOAL_LIMIT_KG) return 'goal-too-heavy'
  if (!isCalendarDay(goalDate) || !isCalendarDay(startDay)) return 'bad-day'
  if (goalDate <= startDay) return 'date-not-after-start'
  if (!TRAINING_LEVELS.includes(trainingLevel)) return 'bad-training-level'
  if (typeof useTrend !== 'boolean') return 'bad-use-trend'
}

// What the Goals tab and goal settings show for a Goal. Undefined with no entries. Entries may come in any order.
export function goalView(goal: Goal, entries: readonly Entry[], today: Day): GoalView | undefined {
  const points = entries
    .toSorted((a, b) => a.day.localeCompare(b.day))
    .map((entry) => ({ day: entry.day, estimated1RM: estimate1RM(entry.weightKg, entry.reps) }))
  const latest = points.at(-1)
  if (!latest) return undefined
  const start = points.findLast((point) => point.day <= goal.startDay) ?? points[0]
  const current = latest.estimated1RM
  const reached = current >= goal.goalKg
  const way = goal.goalKg - start.estimated1RM
  // A goal at or below the start has no way to go: it's all or nothing.
  const share = reached ? 1 : way <= 0 ? 0 : clamp((current - start.estimated1RM) / way, 0, 1)
  const months = Math.max(1, monthsBetween(today, goal.goalDate))
  const weightBounds = goalWeightBounds(current)
  const forecast = goalForecast(goal, entries, today, { current, months, ...weightBounds, stepKg: GOAL_STEP_KG })
  // Depends on the goal weight and the rate, not the goal date, so it stays put as the date slider's thumb moves.
  const maxMonths = wholeYears(Math.max(MIN_SLIDER_MONTHS, forecast.months ?? FORECAST_MAX_MONTHS, months))
  return {
    start,
    current,
    share,
    reached,
    kgToGo: Math.max(0, goal.goalKg - current),
    datePassed: today > goal.goalDate && !reached,
    sliders: { ...weightBounds, months, maxMonths },
    forecast,
    chart: goalChart(goal, start, points, today),
  }
}

const wholeYears = (months: number) => Math.ceil(months / 12) * 12
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

// The default for a new Goal, starting today, on the default rate (the Trend if there is one). Undefined with no
// entries: a Goal needs a start.
export function newGoal(entries: readonly Entry[], today: Day): Goal | undefined {
  const current = currentEstimate(entries)?.estimated1RM
  if (current === undefined) return undefined
  const { minKg, maxKg } = goalWeightBounds(current)
  const goal: Goal = {
    goalKg: clamp(roundUp(current * (1 + DEFAULT_GAIN)), minKg, maxKg),
    goalDate: addMonths(today, DEFAULT_MONTHS),
    startDay: today,
    trainingLevel: 'intermediate',
    useTrend: false,
  }
  return withDefaultRate(goal, trendKgPerMonth(entries, today))
}

// The goal weight slider: from current rounded down (at least 20 kg) to 100 kg above that, or twice current if higher.
function goalWeightBounds(current: number) {
  const minKg = Math.max(MIN_GOAL_KG, roundDown(current))
  return { minKg, maxKg: Math.max(minKg + 100, roundUp(current * 2)) }
}

// The same day of the month, `months` later, or the month's last day if it's shorter ("2026-08-31" + 6 is "2027-02-28").
export function addMonths(day: Day, months: number): Day {
  const [year, month, date] = day.split('-').map(Number)
  const first = new Date(Date.UTC(year, month - 1 + months, 1))
  const lastDate = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate()
  first.setUTCDate(Math.min(date, lastDate))
  return first.toISOString().slice(0, 10)
}

// Calendar months from one day to another, ignoring the day of the month: Dec 19 to Jun 1 is 6.
function monthsBetween(from: Day, to: Day): number {
  const [fromYear, fromMonth] = from.split('-').map(Number)
  const [toYear, toMonth] = to.split('-').map(Number)
  return (toYear - fromYear) * 12 + toMonth - fromMonth
}

const isStep = (kg: number) => Number.isInteger(kg / GOAL_STEP_KG)

// Tiny offsets absorb floating-point error, so 115.00000001 doesn't round up a whole step.
const roundUp = (kg: number) => Math.ceil(kg / GOAL_STEP_KG - 1e-9) * GOAL_STEP_KG
const roundDown = (kg: number) => Math.floor(kg / GOAL_STEP_KG + 1e-9) * GOAL_STEP_KG
