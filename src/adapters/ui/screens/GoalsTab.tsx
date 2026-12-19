import { Pencil } from 'lucide-react'
import type { ExerciseGoal } from '../../../application/goals'
import { formatWeight } from '../format'
import { GoalProgress } from '../GoalProgress'
import { Kg } from '../Kg'
import { press } from '../press'

// The exercise screen's Goals tab, for an exercise with entries: its Goal and the progress meter, or a card to set one.
// Goal settings open over the screen (onEdit), so they're drawn by the exercise screen.
export function GoalsTab({ goal, onEdit }: { goal: ExerciseGoal | 'no-goal'; onEdit: () => void }) {
  if (goal === 'no-goal' || !goal.view) {
    return (
      <div className="mx-5 mt-6 rounded-card border border-separator bg-surface p-5">
        <h2 className="text-title">No strength goal</h2>
        <p className="mt-2 text-subhead text-label-secondary">
          Pick an estimated 1RM to reach by a date, and see how far you've come.
        </p>
        <button onClick={onEdit} className={`mt-5 min-h-12 w-full rounded-full bg-tint px-5 text-headline text-on-tint ${press}`}>
          Set goal
        </button>
      </div>
    )
  }
  return (
    <section aria-label="Your strength goal" className="px-5 pt-5">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-subhead text-label-secondary">Your strength goal</p>
          <h2 className="mt-1 text-large-title tabular-nums">
            {formatWeight(goal.goal.goalKg)}
            <Kg />
          </h2>
        </div>
        <button
          aria-label="Edit goal"
          onClick={onEdit}
          className={`grid size-11 shrink-0 place-items-center rounded-full bg-surface-raised text-tint ${press}`}
        >
          <Pencil size={24} strokeWidth={1.75} aria-hidden />
        </button>
      </div>
      <GoalProgress view={goal.view} />
    </section>
  )
}
