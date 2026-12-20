// Display formatting for screens. Today's date comes from the local clock here, never from domain/.
import type { Day, RepsProblem, WeightProblem } from '../../domain/entry'
import { dayNumber } from '../../domain/day'
import type { TrainingLevel } from '../../domain/goal'

// A Training level's name, as its chip and goal settings' notes show it.
export const TRAINING_LEVEL_LABELS: Record<TrainingLevel, string> = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' }

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// The user's local date as a Day ("2026-10-31").
export function localToday(now = new Date()): Day {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

const LONG_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// A day's month and year: "June 2027".
export function monthYearLabel(day: Day): string {
  const [year, month] = day.split('-').map(Number)
  return `${LONG_MONTHS[month - 1]} ${year}`
}

// A day's short month and year: "Jun 2027".
export function shortMonthYearLabel(day: Day): string {
  const [year, month] = day.split('-').map(Number)
  return `${MONTHS[month - 1]} ${year}`
}

// "Today", else "17 Sep", plus the year when it isn't this year: "17 Sep 2025".
export function dayLabel(day: Day, today: Day): string {
  if (day === today) return 'Today'
  const [year, month, date] = day.split('-').map(Number)
  const yearSuffix = day.slice(0, 4) === today.slice(0, 4) ? '' : ` ${year}`
  return `${date} ${MONTHS[month - 1]}${yearSuffix}`
}

// A moment's local date with the year: "3 Nov 2026".
export function dateLabel(date: Date): string {
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

// "1 exercise", "6 exercises", "0 entries".
export function countLabel(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`
}

// How long ago a day was: "Today", "Yesterday", "4 days ago", "3 weeks ago", "5 months ago", "2 years ago".
export function agoLabel(day: Day, today: Day): string {
  const days = dayNumber(today) - dayNumber(day)
  if (days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 14) return `${days} days ago`
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`
  // Capped at 11, so 360 days reads "11 months ago" rather than "12 months ago".
  if (days < 365) return `${Math.min(11, Math.floor(days / 30))} months ago`
  const years = Math.floor(days / 365)
  return years === 1 ? '1 year ago' : `${years} years ago`
}

// Weights drop trailing zeros: 122.5, 100.
export const formatWeight = (kg: number) => String(Math.round(kg * 100) / 100)

// Estimated 1RM, rounded to one decimal.
export const formatEstimate = (kg: number) => kg.toFixed(1)

// A chart axis label: one decimal at most, as formatEstimate rounds, without trailing zeros: 46.7, 102.5, 100.
export const formatAxisWeight = (kg: number) => String(Math.round(kg * 10) / 10)

// The Forecast's rate now: "About +0.8 kg a month". A light lift's rate can round to 0, which would read as none.
export function rateLabel(kgPerMonth: number): string {
  const rounded = Math.round(kgPerMonth * 10) / 10
  return rounded > 0 ? `About +${rounded} kg a month` : 'Less than 0.1 kg a month'
}

// "+2.9" or "−1.3" (a real minus sign, U+2212). `rising` is true only above zero after rounding.
export function formatChange(change: number): { text: string; rising: boolean } {
  const rounded = Math.round(change * 10) / 10
  return { text: `${rounded < 0 ? '−' : '+'}${Math.abs(rounded).toFixed(1)}`, rising: rounded > 0 }
}

// Short warnings that say only what's wrong, for the entry page's estimate line.
const WARNINGS: Record<WeightProblem | RepsProblem, string> = {
  'not-a-number': 'Numbers only',
  'too-heavy': 'Max 999.99 kg',
  'too-many-decimals': 'Max 2 decimals',
  'not-positive': 'Weight must be more than 0',
  'not-whole': 'Whole reps only',
  'too-many': 'Max 12 reps',
  'too-few': 'At least 1 rep',
}
export const warningText = (problem: WeightProblem | RepsProblem) => WARNINGS[problem]
