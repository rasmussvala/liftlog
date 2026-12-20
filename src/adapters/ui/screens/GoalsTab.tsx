import { Info, Pencil } from 'lucide-react'
import type { ExerciseGoal } from '../../../application/goals'
import type { Day } from '../../../domain/entry'
import { ForecastInfoButton } from '../ForecastInfo'
import { formatEstimate, formatWeight, shortMonthYearLabel } from '../format'
import { GoalChart } from '../GoalChart'
import { GoalProgress } from '../GoalProgress'
import { Kg } from '../Kg'
import { press } from '../press'

// The exercise screen's Goals tab: its Goal, the progress meter and the chart, or a card to set one. A Goal whose
// entries were all deleted is kept and shown, with nothing to measure it against: it can only be removed until a set
// is logged. Goal settings open over the screen (onEdit), so they're drawn by the exercise screen.
export function GoalsTab({
  exerciseGoal,
  today,
  onEdit,
  onRemove,
}: {
  exerciseGoal: ExerciseGoal | 'no-goal'
  today: Day
  onEdit: () => void
  // Asks first.
  onRemove: () => void
}) {
  if (exerciseGoal === 'no-goal') {
    return (
      <div className="mx-5 mt-6 rounded-card border border-separator bg-surface p-5">
        <h2 className="text-title">No strength goal</h2>
        <p className="mt-2 text-subhead text-label-secondary">
          Choose a weight and a date, and get a science-backed forecast.
        </p>
        <button onClick={onEdit} className={`mt-5 min-h-12 w-full rounded-full bg-tint px-5 text-headline text-on-tint ${press}`}>
          Set goal
        </button>
      </div>
    )
  }
  const { goal, view } = exerciseGoal
  if (!view) {
    return (
      <section aria-label="Your strength goal" className="px-5 pt-5 pb-8">
        <p className="text-subhead text-label-secondary">Your strength goal</p>
        <h2 className="mt-1 text-large-title tabular-nums">
          {formatWeight(goal.goalKg)}
          <Kg />
        </h2>
        <p className="mt-1 text-subhead text-label-secondary">By {shortMonthYearLabel(goal.goalDate)}</p>
        <p className="mt-6 text-subhead text-label-secondary">Log a set to see how close you are to your goal.</p>
        <button onClick={onRemove} className={`mt-8 min-h-14 w-full rounded-card bg-surface text-body text-destructive ${press}`}>
          Remove goal
        </button>
      </section>
    )
  }
  return (
    <section aria-label="Your strength goal" className="px-5 pt-5 pb-8">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-subhead text-label-secondary">Your strength goal</p>
          <h2 className="mt-1 text-large-title tabular-nums">
            {formatWeight(goal.goalKg)}
            <Kg />
          </h2>
          {view.datePassed && <p className="mt-1 text-subhead text-label-secondary">Goal date passed</p>}
        </div>
        <button
          aria-label="Edit goal"
          onClick={onEdit}
          className={`grid size-11 shrink-0 place-items-center rounded-full bg-surface-raised text-tint ${press}`}
        >
          <Pencil size={24} strokeWidth={1.75} aria-hidden />
        </button>
      </div>
      <GoalProgress view={view} />
      <div className="overflow-hidden rounded-card border border-separator bg-surface">
        <div className="flex items-end justify-between gap-4 px-5 pt-5 pb-4">
          <div>
            <p className="text-footnote text-label-secondary">Current 1RM</p>
            <p className="mt-1 text-headline tabular-nums">
              {formatEstimate(view.current)}
              <Kg />
            </p>
          </div>
          <div className="text-right">
            <p className="text-footnote text-label-secondary">Goal date</p>
            <p className="mt-1 text-headline">{shortMonthYearLabel(goal.goalDate)}</p>
          </div>
        </div>
        <div className="px-2">
          <GoalChart chart={view.chart} goalKg={goal.goalKg} goalDate={goal.goalDate} today={today} />
        </div>
        <div className="flex items-center gap-2 border-t border-separator py-1 pr-1 pl-4">
          <ul
            aria-hidden
            className="flex flex-1 flex-wrap items-center gap-x-6 gap-y-2 py-2 text-footnote text-label-secondary"
          >
            {/* Keys drawn as the chart draws each line and the Range, in the chart's tint. */}
            <li className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-3.5 rounded-full bg-tint" />
              Your progress
            </li>
            <li className="flex items-center gap-1.5">
              <svg width="14" height="2" className="text-tint">
                <line x1="0" x2="14" y1="1" y2="1" stroke="currentColor" strokeWidth="2" strokeDasharray="4 3" />
              </svg>
              Plan
            </li>
            <li className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-3.5 border-y border-tint/50 bg-tint/12" />
              Range
            </li>
          </ul>
          <ForecastInfoButton
            label="How the forecast works"
            className={`grid size-11 shrink-0 place-items-center rounded-full text-tint ${press}`}
          >
            <Info size={24} strokeWidth={1.75} aria-hidden />
          </ForecastInfoButton>
        </div>
      </div>
    </section>
  )
}
