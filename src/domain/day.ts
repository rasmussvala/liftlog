// Day and month arithmetic on Days ("2026-10-31", the user's local date), ignoring time zones and DST.
import type { Day } from './entry'

const DAY_MS = 86_400_000

// The average month, for turning days into months and back.
export const DAYS_PER_MONTH = 30.44

// A Day as a whole number of days since 1970-01-01, so day arithmetic ignores time zones and DST.
export const dayNumber = (day: Day) => {
  const [year, month, date] = day.split('-').map(Number)
  return Date.UTC(year, month - 1, date) / DAY_MS
}

// The Day a day number falls on. Fractions round down.
export const dayFromNumber = (n: number): Day => new Date(Math.floor(n) * DAY_MS).toISOString().slice(0, 10)

// The same day of the month, `months` later, or the month's last day if it's shorter ("2026-08-31" + 6 is "2027-02-28").
export function addMonths(day: Day, months: number): Day {
  const [year, month, date] = day.split('-').map(Number)
  const first = new Date(Date.UTC(year, month - 1 + months, 1))
  const lastDate = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate()
  first.setUTCDate(Math.min(date, lastDate))
  return first.toISOString().slice(0, 10)
}

// Calendar months from one day to another, ignoring the day of the month: Dec 19 to Jun 1 is 6.
export function monthsBetween(from: Day, to: Day): number {
  const [fromYear, fromMonth] = from.split('-').map(Number)
  const [toYear, toMonth] = to.split('-').map(Number)
  return (toYear - fromYear) * 12 + toMonth - fromMonth
}
