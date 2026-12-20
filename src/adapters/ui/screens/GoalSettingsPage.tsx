import { AlertTriangle, ChevronLeft, Info } from 'lucide-react'
import { useState } from 'react'
import { removeGoal, saveGoal } from '../../../application/goals'
import type { LogbookStore } from '../../../application/logbookStore'
import type { Day, Entry } from '../../../domain/entry'
import { withDefaultRate } from '../../../domain/forecast'
import { addMonths } from '../../../domain/day'
import { GOAL_STEP_KG, goalView, newGoal, type Goal } from '../../../domain/goal'
import { CoverPage } from '../CoverPage'
import { ForecastInfoButton } from '../ForecastInfo'
import { countLabel, formatWeight, monthYearLabel } from '../format'
import { GoalSlider } from '../GoalSlider'
import { press } from '../press'
import { TrainingLevelPicker } from '../TrainingLevelPicker'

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

// Set or edit a Goal on a CoverPage: the goal weight and goal date sliders with ▼ markers at the Forecast, the
// Training level picker, a note when the goal differs from the Forecast, and Remove goal when editing. The Forecast
// follows the draft live. Done saves; Back leaves, asking first only if something changed.
export function GoalSettingsPage({ store, exerciseId, entries, goal, today, onClosed }: GoalSettingsPageProps) {
  // What the page opened with. newGoal only gives undefined with no entries, which this page never has.
  const [initial] = useState(() => goal ?? newGoal(entries, today)!)
  const [goalKg, setGoalKg] = useState(initial.goalKg)
  // Kept as the stored date until the date slider moves, so an edit that leaves it alone doesn't shift it.
  const [goalDate, setGoalDate] = useState(initial.goalDate)
  const [trainingLevel, setTrainingLevel] = useState(initial.trainingLevel)
  const [useTrend, setUseTrend] = useState(initial.useTrend)
  const draft = { ...initial, goalKg, goalDate, trainingLevel, useTrend }
  const view = goalView(draft, entries, today)!
  const { sliders, forecast } = view
  // The goal weight slider's ends depend only on current, so they never move under the thumb. The date slider's end
  // follows the goal weight and rate, not the date, so it stays put as its own thumb moves.
  const [weight] = useState(() => sliders)
  const [busy, setBusy] = useState(false)
  const [closing, setClosing] = useState(false)
  const changed =
    goalKg !== initial.goalKg ||
    goalDate !== initial.goalDate ||
    trainingLevel !== initial.trainingLevel ||
    useTrend !== initial.useTrend
  const setMonths = (months: number) => setGoalDate(addMonths(today, months))
  const reset = () => {
    const rate = withDefaultRate({ trainingLevel, useTrend }, forecast.trend)
    setTrainingLevel(rate.trainingLevel)
    setUseTrend(rate.useTrend)
  }
  const forecastKg = forecast.reachedKg !== goalKg ? forecast.reachedKg : undefined
  // Markers only where the Forecast differs. The date slider always reaches the forecast month.
  const forecastMonths = forecast.monthsToGoal !== sliders.months ? forecast.monthsToGoal : undefined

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
        <GoalSlider
          id="goal-weight"
          label="My strength goal"
          valueLabel={`${formatWeight(goalKg)} kg`}
          range={{
            min: weight.minKg,
            max: weight.maxKg,
            step: GOAL_STEP_KG,
            minLabel: `${formatWeight(weight.minKg)} kg`,
            maxLabel: `${formatWeight(weight.maxKg)} kg`,
          }}
          value={goalKg}
          onChange={setGoalKg}
          marker={
            forecastKg === undefined
              ? undefined
              : { value: forecastKg, label: `Set the goal to ${formatWeight(forecastKg)} kg, the forecast` }
          }
        />
        <GoalSlider
          id="goal-date"
          label="I want to get there by"
          valueLabel={monthYearLabel(goalDate)}
          range={{
            min: 1,
            max: sliders.maxMonths,
            step: 1,
            minLabel: '1 month',
            maxLabel: countLabel(sliders.maxMonths / 12, 'year'),
          }}
          value={sliders.months}
          valueText={monthYearLabel(goalDate)}
          onChange={setMonths}
          marker={
            forecastMonths === undefined
              ? undefined
              : {
                  value: forecastMonths,
                  label: `Set the goal date to ${monthYearLabel(addMonths(today, forecastMonths))}, the forecast`,
                }
          }
        />

        <TrainingLevelPicker
          trainingLevel={trainingLevel}
          forecast={forecast}
          onLevel={setTrainingLevel}
          onUseTrend={setUseTrend}
          onReset={reset}
        />

        <ForecastInfoButton className={`mt-4 flex min-h-11 items-center gap-2 text-subhead text-tint ${press}`}>
          <Info size={18} aria-hidden />
          How the forecast works
        </ForecastInfoButton>

        {forecast.differs && (
          <div role="status" className="mt-4 flex gap-3 rounded-control border border-separator bg-surface-raised p-4">
            <AlertTriangle size={21} className="mt-0.5 shrink-0 text-label-secondary" aria-hidden />
            <p className="text-subhead">Your goal differs from the forecast. Tap a ▼ to match it.</p>
          </div>
        )}

        {goal && (
          <button onClick={remove} className={`mt-8 min-h-14 w-full rounded-card bg-surface text-body text-destructive ${press}`}>
            Remove goal
          </button>
        )}
      </section>
    </CoverPage>
  )
}
