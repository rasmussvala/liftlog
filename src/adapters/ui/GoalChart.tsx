// The Goals tab's chart, as plain SVG with no chart library: progress since the Goal started against the Plan,
// with the Range shaded around it. The model (domain/goalChart.ts) gives day numbers and kg; this only draws them.
import { useId } from 'react'
import type { Day } from '../../domain/entry'
import type { GoalChart as GoalChartModel } from '../../domain/goalChart'
import { dayLabel, formatEstimate, formatWeight, shortMonthYearLabel } from './format'

// Drawing size in SVG units. The SVG scales to the card's width. The left padding holds the kg labels.
const W = 340
const PLOT = { left: 40, top: 10, width: 288, height: 132 }
const BASELINE = PLOT.top + PLOT.height
const RIGHT = PLOT.left + PLOT.width
// Two rows of dates under the plot: the start and the goal date, then the latest entry, so they never overlap.
const DATE_ROWS = [BASELINE + 18, BASELINE + 35]
const H = DATE_ROWS[1] + 6
// Room a "Jun 2027" label needs, in SVG units at footnote size.
const DATE_WIDTH = 60

export function GoalChart({ chart, goalKg, goalDate, today }: { chart: GoalChartModel; goalKg: number; goalDate: Day; today: Day }) {
  const clip = useId()
  const { start, end, lo, hi, ticks, plan, range, progress } = chart
  const x = (day: number) => PLOT.left + ((day - start) / (end - start)) * PLOT.width
  const y = (kg: number) => PLOT.top + (1 - (kg - lo) / (hi - lo)) * PLOT.height
  const path = (points: readonly { dayNumber: number; kg: number }[]) =>
    points.map((point, i) => `${i === 0 ? 'M' : 'L'} ${x(point.dayNumber)} ${y(point.kg)}`).join(' ')
  const rangeArea = `${path(range.high)} ${path(range.low.toReversed()).replace(/^M/, 'L')} Z`
  const first = progress[0]
  const latest = progress.at(-1)!
  const latestX = x(latest.dayNumber)
  const goalX = x(plan.at(-1)!.dayNumber)
  // Past the goal date the plot runs on to today; a goal date too close to the start would land on its label.
  const showGoalDate = goalX - PLOT.left >= DATE_WIDTH * 2
  const latestAnchor = latestX < PLOT.left + DATE_WIDTH / 2 ? 'start' : latestX > RIGHT - 10 ? 'end' : 'middle'
  const summary =
    `Your estimated 1RM went from ${formatEstimate(first.kg)} to ${formatEstimate(latest.kg)} kilograms since ${dayLabel(first.day, today)}, ` +
    `against a plan reaching ${formatWeight(goalKg)} kilograms by ${shortMonthYearLabel(goalDate)}, ` +
    `with a range of ${formatEstimate(range.lowEnd)} to ${formatEstimate(range.highEnd)} kilograms.`

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full select-none" role="img" aria-label={summary}>
      <defs>
        <clipPath id={clip}>
          <rect x={PLOT.left} y={PLOT.top} width={PLOT.width} height={PLOT.height} />
        </clipPath>
      </defs>
      {/* Solid hairlines, as in the progress chart: at the start, the goal and round values clear of both. */}
      {ticks.map((kg) => (
        <g key={kg}>
          <line x1={PLOT.left} x2={RIGHT} y1={y(kg)} y2={y(kg)} className="stroke-separator" strokeWidth={1} />
          <text x={PLOT.left - 6} y={y(kg) + 4} textAnchor="end" className="fill-label-secondary text-footnote tabular-nums">
            {formatWeight(kg)}
          </text>
        </g>
      ))}
      <g clipPath={`url(#${clip})`}>
        <path d={rangeArea} className="fill-tint" opacity={0.12} />
        <path d={path(range.high)} fill="none" className="stroke-tint" strokeWidth={1} strokeOpacity={0.5} />
        <path d={path(range.low)} fill="none" className="stroke-tint" strokeWidth={1} strokeOpacity={0.5} />
      </g>
      <path d={path(plan)} fill="none" className="stroke-tint" strokeWidth={2} strokeDasharray="5 4" strokeLinecap="round" />
      <path d={path(progress)} fill="none" className="stroke-tint" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      {progress.slice(0, -1).map((point) => (
        <circle key={point.day} cx={x(point.dayNumber)} cy={y(point.kg)} r={3.5} className="fill-surface stroke-tint" strokeWidth={2} />
      ))}
      {/* Today: a surface ring keeps the dot readable where it sits on the Plan and the Range's edges. */}
      <circle cx={latestX} cy={y(latest.kg)} r={5} className="fill-tint stroke-surface" strokeWidth={2} />
      <text x={PLOT.left} y={DATE_ROWS[0]} className="fill-label-secondary text-footnote">
        {shortMonthYearLabel(first.day)}
      </text>
      {showGoalDate && (
        <text x={goalX} y={DATE_ROWS[0]} textAnchor="end" className="fill-label-secondary text-footnote">
          {shortMonthYearLabel(goalDate)}
        </text>
      )}
      {latest !== first && (
        <text x={latestX} y={DATE_ROWS[1]} textAnchor={latestAnchor} className="fill-label-secondary text-footnote">
          {dayLabel(latest.day, today)}
        </text>
      )}
    </svg>
  )
}

