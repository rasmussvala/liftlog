// The Forecast: where a Goal's rate of gain would get the user (GLOSSARY.md). The numbers come from
// docs/research/strength-gain-rates.md.
import { DAYS_PER_MONTH, dayNumber } from './day'
import type { Day, Entry } from './entry'
import { gainAfter, monthsToGain } from './gainCurve'
import type { Goal, TrainingLevel } from './goal'
import { estimate1RM } from './progress'

// Monthly gain at the start, as a share of 1RM: the middle of the research's ranges
// (beginner 2–4%, intermediate 0.5–1%, advanced 0.2–0.5% a month). docs/research/strength-gain-rates.md, §1.
const LEVEL_PACE: Record<TrainingLevel, number> = { beginner: 0.03, intermediate: 0.0075, advanced: 0.0035 }

// The Trend is a least-squares line through the entries in this many days up to today: the last 12 weeks.
const TREND_WINDOW_DAYS = 84
// With fewer entries, or entries closer together than this, there's no Trend.
const TREND_MIN_ENTRIES = 3
const TREND_MIN_SPAN_DAYS = 28
// The Forecast looks this far ahead, as far as the goal date slider can reach: 10 years.
export const FORECAST_MAX_MONTHS = 120

export interface Forecast {
  // kg a month the Estimated 1RM has been rising over the last 12 weeks, or undefined when there's no Trend.
  trend: number | undefined
  // The Goal uses the Trend and there is one. A Goal saved with useTrend but no Trend left uses its Training level.
  usingTrend: boolean
  // kg a month the Forecast gains at now, before it slows.
  kgPerMonth: number
  // The Estimated 1RM reached by the goal date, in goal weight steps and within the goal weight slider. Undefined
  // for a goal date before today.
  reachedKg: number | undefined
  // Whole months from today until the forecast weight, rounded as reachedKg is, reaches the goal weight; at least 1.
  // Undefined when it isn't within 10 years, or when current is already at the goal weight: then any goal date will do.
  monthsToGoal: number | undefined
  // Goal settings' ▼ markers: where tapping one moves its slider. Each is undefined when its thumb is already there,
  // or there's nowhere to move it (a month out of reach, a weight by a passed date); both are once the goal matches.
  markers: { kg: number | undefined; months: number | undefined }
  // Neither the goal weight nor the goal date is where the Forecast puts it, and there's a marker to tap.
  differs: boolean
  // The Training level and switch are as withDefaultRate sets them, so there's nothing to reset.
  isDefaultRate: boolean
}

// Where goal settings' sliders are, which the Forecast is measured against.
export interface ForecastSliders {
  current: number
  // Whole months from today to the goal date.
  months: number
  // The goal date is before today, so `months` (the thumb's 1 month) isn't it.
  dateBeforeToday: boolean
  minKg: number
  maxKg: number
  stepKg: number
}

// The Forecast for a Goal, from today on: it starts at current and gains at the rate in use, slowing over time.
export function goalForecast(goal: Goal, entries: readonly Entry[], today: Day, sliders: ForecastSliders): Forecast {
  const { current, months, dateBeforeToday, minKg, maxKg, stepKg } = sliders
  const trend = trendKgPerMonth(entries, today)
  const usingTrend = goal.useTrend && trend !== undefined
  const kgPerMonth = usingTrend ? trend : current * LEVEL_PACE[goal.trainingLevel]
  // A weight by a goal date already passed means nothing: only the date marker can fix that.
  const reached = kgPerMonth > 0 && !dateBeforeToday ? Math.round((current + gainAfter(months, kgPerMonth)) / stepKg) * stepKg : undefined
  const reachedKg = reached === undefined ? undefined : Math.min(maxKg, Math.max(minKg, reached))
  // The first whole month whose forecast weight rounds, as reachedKg does, to the goal weight or more. Rounding both
  // markers the same way means tapping the weight marker never moves the date marker.
  const toGoal = Math.max(1, Math.ceil(monthsToGain(goal.goalKg - stepKg / 2 - current, kgPerMonth) - 1e-9))
  const monthsToGoal = current < goal.goalKg && toGoal <= FORECAST_MAX_MONTHS ? toGoal : undefined
  // The goal matches the Forecast when either marker would land on its slider's thumb. Weights come in steps, so the
  // forecast month's weight is seldom exactly the goal weight: one tap on either marker is enough. A forecast kept
  // at the slider's end only says it's at least that far, so it never matches. A passed goal date never matches,
  // even when the forecast month is its thumb's 1 month.
  const datesMatch = !dateBeforeToday && monthsToGoal === months
  const matches = reached === goal.goalKg || (monthsToGoal !== undefined && datesMatch)
  const markers = {
    kg: matches || reachedKg === goal.goalKg ? undefined : reachedKg,
    months: matches || datesMatch ? undefined : monthsToGoal,
  }
  const differs = markers.kg !== undefined || markers.months !== undefined
  return { trend, usingTrend, kgPerMonth, reachedKg, monthsToGoal, markers, differs, isDefaultRate: isDefault(goal, trend) }
}

// The rate a Goal starts from, and what goal settings' reset returns to: the Trend when there is one (keeping the
// Training level, so turning the switch off restores it), or Intermediate.
type Rate = Pick<Goal, 'trainingLevel' | 'useTrend'>
export function withDefaultRate<T extends Rate>(goal: T, trend: number | undefined): T {
  return trend === undefined ? { ...goal, trainingLevel: 'intermediate', useTrend: false } : { ...goal, useTrend: true }
}

// Without a Trend the switch is hidden, so a saved useTrend doesn't count: only the Training level shows.
function isDefault(goal: Goal, trend: number | undefined): boolean {
  return trend === undefined ? goal.trainingLevel === 'intermediate' : goal.useTrend
}

// The Trend: worked out fresh from the entries, never stored. Undefined with too few entries, too short a span,
// or a line that isn't rising.
export function trendKgPerMonth(entries: readonly Entry[], today: Day): number | undefined {
  const end = dayNumber(today)
  const points = entries
    .map((entry) => ({ x: dayNumber(entry.day), y: estimate1RM(entry.weightKg, entry.reps) }))
    .filter((point) => point.x <= end && point.x > end - TREND_WINDOW_DAYS)
  if (points.length < TREND_MIN_ENTRIES) return undefined
  const xs = points.map((point) => point.x)
  if (Math.max(...xs) - Math.min(...xs) < TREND_MIN_SPAN_DAYS) return undefined
  const meanX = xs.reduce((sum, x) => sum + x, 0) / points.length
  const meanY = points.reduce((sum, point) => sum + point.y, 0) / points.length
  const covariance = points.reduce((sum, point) => sum + (point.x - meanX) * (point.y - meanY), 0)
  const variance = points.reduce((sum, point) => sum + (point.x - meanX) ** 2, 0)
  const slope = (covariance / variance) * DAYS_PER_MONTH
  return slope > 0 ? slope : undefined
}
