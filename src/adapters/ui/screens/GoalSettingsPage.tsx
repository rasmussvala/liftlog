import { ChevronLeft } from 'lucide-react'
import { useState } from 'react'
import { removeGoal, saveGoal } from '../../../application/goals'
import type { LogbookStore } from '../../../application/logbookStore'
import type { Day, Entry } from '../../../domain/entry'
import { addMonths, GOAL_STEP_KG, goalView, newGoal, type Goal } from '../../../domain/goal'
import { CoverPage } from '../CoverPage'
import { countLabel, formatWeight, monthYearLabel } from '../format'
import { press } from '../press'

interface GoalSettingsPageProps {
  store: LogbookStore
  exerciseId: number
  // The exercise has at least one: the Goals tab only offers goal settings then.
  entries: readonly Entry[]
  // The Goal to edit, or undefined to set a new one from the defaults.
  goal: Goal | undefined
  today: Day
  onClosed: () => void
}

// Set or edit a Goal on a CoverPage: the goal weight and goal date sliders, and Remove goal when editing.
// Done saves; Back leaves, asking first only if something changed.
export function GoalSettingsPage({ store, exerciseId, entries, goal, today, onClosed }: GoalSettingsPageProps) {
  // What the page opened with. newGoal only gives undefined with no entries, which this page never has.
  const [initial] = useState(() => goal ?? newGoal(entries, today)!)
  const [goalKg, setGoalKg] = useState(initial.goalKg)
  // Kept as the stored date until the date slider moves, so an edit that leaves it alone doesn't shift it.
  const [goalDate, setGoalDate] = useState(initial.goalDate)
  const draft = { ...initial, goalKg, goalDate }
  const view = goalView(draft, entries, today)!
  // The slider ends as the page opened, so they never move under the thumb.
  const [bounds] = useState(() => view.sliders)
  const [busy, setBusy] = useState(false)
  const [closing, setClosing] = useState(false)
  const changed = goalKg !== initial.goalKg || goalDate !== initial.goalDate

  // On failure the page stays open, so nothing picked is lost.
  const run = async (action: () => Promise<unknown>, failure: string) => {
    if (busy || closing) return
    setBusy(true)
    try {
      await action()
      setClosing(true)
    } catch (error) {
      console.error(failure, error)
    } finally {
      setBusy(false)
    }
  }
  const done = () => {
    const { goalKg, goalDate, trainingLevel, useTrend } = draft
    void run(() => saveGoal(store, exerciseId, { goalKg, goalDate, trainingLevel, useTrend }, today), 'Saving the goal failed')
  }
  const back = () => {
    if (busy || closing) return
    // The browser's own confirm(): on iPhone it's a real iOS alert.
    if (changed && !window.confirm('Discard changes?')) return
    setClosing(true)
  }
  const remove = () => {
    if (!window.confirm('Remove this goal? You can set a new goal later.')) return
    void run(() => removeGoal(store, exerciseId), 'Removing the goal failed')
  }

  const header = (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center pt-1">
      <button onClick={back} className={`flex min-h-11 items-center justify-self-start text-body text-tint ${press}`}>
        <ChevronLeft size={24} aria-hidden />
        <span>Back</span>
      </button>
      <h2 id="goal-settings-title" className="text-headline">
        Goal settings
      </h2>
      <button onClick={done} className={`min-h-11 justify-self-end text-headline text-tint ${press}`}>
        Done
      </button>
    </div>
  )

  return (
    <CoverPage header={header} closing={closing} onGone={onClosed}>
      <section aria-labelledby="goal-settings-title" className="pb-8">
        <label htmlFor="goal-weight" className="mt-6 flex items-center justify-between text-headline">
          <span>My strength goal</span>
          <span className="tabular-nums">{formatWeight(goalKg)} kg</span>
        </label>
        <div className="goal-range-wrap mt-3">
          <input
            id="goal-weight"
            type="range"
            min={bounds.minKg}
            max={bounds.maxKg}
            step={GOAL_STEP_KG}
            value={goalKg}
            onChange={(event) => setGoalKg(Number(event.target.value))}
            className="goal-range w-full"
          />
        </div>
        <div className="flex justify-between text-footnote text-label-secondary tabular-nums">
          <span>{formatWeight(bounds.minKg)} kg</span>
          <span>{formatWeight(bounds.maxKg)} kg</span>
        </div>

        <label htmlFor="goal-date" className="mt-6 flex items-center justify-between text-headline">
          <span>I want to get there by</span>
          <span>{monthYearLabel(goalDate)}</span>
        </label>
        <div className="goal-range-wrap mt-3">
          <input
            id="goal-date"
            type="range"
            min={1}
            max={bounds.maxMonths}
            step={1}
            value={view.sliders.months}
            aria-valuetext={monthYearLabel(goalDate)}
            onChange={(event) => setGoalDate(addMonths(today, Number(event.target.value)))}
            className="goal-range w-full"
          />
        </div>
        <div className="flex justify-between text-footnote text-label-secondary">
          <span>1 month</span>
          <span>{countLabel(Math.ceil(bounds.maxMonths / 12), 'year')}</span>
        </div>

        {goal && (
          <button onClick={remove} className={`mt-8 min-h-14 w-full rounded-card bg-surface text-body text-destructive ${press}`}>
            Remove goal
          </button>
        )}
      </section>
    </CoverPage>
  )
}
