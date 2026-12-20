import { AlertTriangle, ChevronLeft, Info } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { removeGoal, saveGoal } from '../../../application/goals'
import type { LogbookStore } from '../../../application/logbookStore'
import type { Day, Entry } from '../../../domain/entry'
import { addMonths } from '../../../domain/day'
import { FORECAST_MAX_MONTHS } from '../../../domain/forecast'
import { GOAL_STEP_KG, type Goal, type GoalView } from '../../../domain/goal'
import { editGoalDraft, goalDraftChanged, goalDraftView, openGoalDraft, type GoalDraftEdit } from '../../../domain/goalDraft'
import { CoverPage } from '../CoverPage'
import { ForecastInfoButton } from '../ForecastInfo'
import { countLabel, formatWeight, monthYearLabel, TRAINING_LEVEL_LABELS } from '../format'
import { GoalSlider } from '../GoalSlider'
import { press } from '../press'
import { RemoveGoalButton } from '../RemoveGoalButton'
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
// Training level picker, a note when the goal differs from the Forecast or is out of its reach, and Remove goal when
// editing. The Forecast follows the draft live. Done saves; Back leaves, asking first only if something changed.
export function GoalSettingsPage({ store, exerciseId, entries, goal, today, onClosed }: GoalSettingsPageProps) {
  // The draft only opens undefined with no entries, which this page never has.
  const [draft, setDraft] = useState(() => openGoalDraft(goal, entries, today)!)
  const edit = (change: GoalDraftEdit) => setDraft((current) => editGoalDraft(current, change, entries, today))
  const { goalKg, goalDate, trainingLevel } = draft.goal
  // The goal weight slider keeps the bounds it opened with, and the date slider's end only grows while the page is
  // open. That end follows the goal weight and rate, not the date, so it stays put as its own thumb moves.
  const view = goalDraftView(draft, entries, today)!
  const { sliders, forecast } = view
  const [busy, setBusy] = useState(false)
  const [closing, setClosing] = useState(false)
  const { kg: forecastKg, months: forecastMonths } = forecast.markers
  const forecastNote = forecast.outOfReach
    ? outOfReachNote(goalKg, goalDate, view)
    : forecast.differs
      ? 'Your goal differs from the forecast. Tap a ▼ to match it.'
      : undefined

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
    const { goalKg, goalDate, trainingLevel, useTrend } = draft.goal
    void run(() => saveGoal(store, exerciseId, { goalKg, goalDate, trainingLevel, useTrend }, today), 'Saving the goal failed')
  }
  const back = () => {
    if (busy || closing) return
    // The browser's own confirm(): on iPhone it's a real iOS alert.
    if (goalDraftChanged(draft) && !window.confirm('Discard changes?')) return
    setClosing(true)
  }
  const remove = () => void run(() => removeGoal(store, exerciseId), 'Removing the goal failed')

  const header = (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center pt-1">
      <button onClick={back} className={`flex min-h-11 items-center justify-self-start text-body text-tint ${press}`}>
        <ChevronLeft size={24} strokeWidth={1.75} aria-hidden />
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
          bounds={{
            min: sliders.minKg,
            max: sliders.maxKg,
            step: GOAL_STEP_KG,
            minLabel: `${formatWeight(sliders.minKg)} kg`,
            maxLabel: `${formatWeight(sliders.maxKg)} kg`,
          }}
          value={goalKg}
          onChange={(kg) => edit({ goalKg: kg })}
          marker={
            forecast.pastEnd.kg
              ? 'past-end'
              : forecastKg === undefined
                ? undefined
                : { value: forecastKg, label: `Set the goal to ${formatWeight(forecastKg)} kg, the forecast` }
          }
        />
        <GoalSlider
          id="goal-date"
          label="I want to get there by"
          valueLabel={monthYearLabel(goalDate)}
          bounds={{
            min: 1,
            max: sliders.maxMonths,
            step: 1,
            minLabel: '1 month',
            maxLabel: countLabel(sliders.maxMonths / 12, 'year'),
          }}
          value={sliders.months}
          valueText={`${monthYearLabel(goalDate)}${sliders.dateBeforeToday ? ', goal date passed' : ''}`}
          onChange={(months) => edit({ months })}
          // The thumb can't sit before today, so until it moves the stored date shows, marked as passed.
          note={sliders.dateBeforeToday ? 'Goal date passed. Move the slider to pick a new one.' : undefined}
          marker={
            forecast.pastEnd.months
              ? 'past-end'
              : forecastMonths === undefined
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
          onLevel={(level) => edit({ trainingLevel: level })}
          onUseTrend={(useTrend) => edit({ useTrend })}
          onReset={() => edit({ resetRate: true, trend: forecast.trend })}
        />

        <ForecastInfoButton className={`mt-4 flex min-h-11 items-center gap-2 text-subhead text-tint ${press}`}>
          <Info size={24} strokeWidth={1.75} aria-hidden />
          How the forecast works
        </ForecastInfoButton>

        {forecastNote && (
          <div role="status" className="mt-4 flex gap-3 rounded-control border border-separator bg-surface-raised p-4">
            <AlertTriangle size={24} strokeWidth={1.75} className="shrink-0 text-label-secondary" aria-hidden />
            <p className="text-subhead">{forecastNote}</p>
          </div>
        )}

        {goal && <RemoveGoalButton onRemove={remove} />}
      </section>
    </CoverPage>
  )
}

// Out of reach there's no date ▼, so say why and what would get there: the weight ▼, a new goal date when a passed
// one leaves no weight ▼, or a lighter goal; and the slowest Training level that would reach it, if any does, in bold
// so it stands out.
function outOfReachNote(goalKg: number, goalDate: Day, { forecast, sliders }: GoalView): ReactNode {
  const { markers, fasterLevel, usingTrend } = forecast
  const fix =
    markers.kg !== undefined
      ? `Tap the ▼ to aim for ${formatWeight(markers.kg)} kg by ${monthYearLabel(goalDate)}`
      : sliders.dateBeforeToday
        ? "Pick a new goal date to see what you'd reach by then"
        : 'Choose a lighter goal'
  const level = fasterLevel && <strong>{TRAINING_LEVEL_LABELS[fasterLevel]}</strong>
  const faster = !level ? null : usingTrend ? <>, or switch off your trend and choose {level}</> : <>, or choose {level}</>
  return (
    <>
      At this pace you won't reach {formatWeight(goalKg)} kg within {FORECAST_MAX_MONTHS / 12} years. {fix}
      {faster}.
    </>
  )
}
