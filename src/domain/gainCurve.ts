// How strength gains slow over time, shared by the Forecast and the Plan. See docs/research/strength-gain-rates.md.

// Gains slow over time: the research fits strength rising with log(time). Here the monthly gain halves after
// this many months. The log shape is from the research; this constant is a prototype assumption.
export const SLOWDOWN_MONTHS = 12

// How far along the plan's gain is after `months` of `totalMonths`: the same log shape, scaled to end at 1.
export function planShare(months: number, totalMonths: number): number {
  if (totalMonths <= 0) return 1
  return Math.log(1 + Math.max(0, months) / SLOWDOWN_MONTHS) / Math.log(1 + totalMonths / SLOWDOWN_MONTHS)
}
