// How strength gains slow over time, shared by the Forecast and the Plan. See docs/research/strength-gain-rates.md.

// Gains slow over time: the research fits strength rising with log(time). Here the monthly gain halves after
// this many months. The log shape is from the research; this constant is a prototype assumption.
export const SLOWDOWN_MONTHS = 12

// How far along the plan's gain is after `months` of `totalMonths`: the same log shape, scaled to end at 1.
export function planShare(months: number, totalMonths: number): number {
  if (totalMonths <= 0) return 1
  return gainAfter(months, 1) / gainAfter(totalMonths, 1)
}

// kg gained after `months`, starting at `kgPerMonth` and slowing on the log curve.
export function gainAfter(months: number, kgPerMonth: number): number {
  return kgPerMonth * SLOWDOWN_MONTHS * Math.log(1 + Math.max(0, months) / SLOWDOWN_MONTHS)
}

// Months to gain `kg` at that rate, slowing on the log curve: 0 if there's nothing to gain, Infinity at no rate.
export function monthsToGain(kg: number, kgPerMonth: number): number {
  if (kg <= 0) return 0
  if (kgPerMonth <= 0) return Infinity
  return SLOWDOWN_MONTHS * (Math.exp(kg / (kgPerMonth * SLOWDOWN_MONTHS)) - 1)
}
