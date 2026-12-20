import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState, type ReactNode } from 'react'
import { exerciseLog, type LogEntry } from '../../../application/entries'
import { exerciseGoal, removeGoal } from '../../../application/goals'
import type { LogbookStore } from '../../../application/logbookStore'
import type { Day, Entry } from '../../../domain/entry'
import { estimate1RM, targets } from '../../../domain/progress'
import type { WeightStepKg } from '../../../domain/weightStep'
import { ExerciseTabs, type ExerciseTab } from '../ExerciseTabs'
import { dayLabel, formatChange, formatEstimate, formatWeight, localToday } from '../format'
import { Kg } from '../Kg'
import { ProgressChart } from '../ProgressChart'
import { PushedScreen } from '../PushedScreen'
import { goHome } from '../router'
import { EntryPage } from './EntryPage'
import { GoalSettingsPage } from './GoalSettingsPage'
import { GoalsTab } from './GoalsTab'

// One exercise, in three tabs: Progress (the chart, then history newest first), Targets and Goals (its Goal, if any).
// A bottom bar holds the tabs and the + for Log entry.
export function ExerciseScreen({
  store,
  id,
  slideIn,
  weightStepKg,
}: {
  store: LogbookStore
  id: number
  slideIn: boolean
  weightStepKg: WeightStepKg
}) {
  const today = localToday()
  const log = useLiveQuery(() => exerciseLog(store, id), [store, id])
  const goalResult = useLiveQuery(() => exerciseGoal(store, id, today), [store, id, today])
  // How the entry page opened, while it's open: Log entry starts on today, a history row locks its day.
  const [entryPage, setEntryPage] = useState<{ day: Day; dayLocked: boolean }>()
  const [goalPageOpen, setGoalPageOpen] = useState(false)
  // Always opens on Progress.
  const [tab, setTab] = useState<ExerciseTab>('progress')
  // The day just saved: its row lights up briefly.
  const [flash, setFlash] = useState<Day>()

  useEffect(() => {
    if (!flash) return
    const timeout = setTimeout(() => setFlash(undefined), 1200)
    return () => clearTimeout(timeout)
  }, [flash])

  // A bad or deleted id shows Home.
  useEffect(() => {
    if (log === 'not-found') goHome()
  }, [log])

  const found = log && log !== 'not-found' ? log : undefined
  const entries = found?.entries.map((item) => item.entry) ?? []
  // The exercise's Goal or 'no-goal', once loaded.
  const goal = goalResult && goalResult !== 'not-found' ? goalResult : undefined

  return (
    <>
      <PushedScreen title={found?.exercise.name ?? ''} slideIn={slideIn}>
        {found && (
          // Log entry always starts on today, whether or not today has an entry.
          <ExerciseTabs selected={tab} onSelect={setTab} onLog={() => setEntryPage({ day: today, dayLocked: false })}>
            {tab === 'progress' ? (
              <>
                <ProgressChart entries={entries} today={today} />
                {found.entries.length === 0 ? (
                  // The chart's empty frame already says sets will show up there, so this only says how.
                  <p className="mt-8 px-5 text-subhead text-label-secondary">Tap + to log your first set.</p>
                ) : (
                  // One grid for every row, so the columns line up: weight, × reps, spacer, estimated 1RM, day.
                  <ul className="mt-6 grid grid-cols-[auto_auto_1fr_auto_auto] tabular-nums">
                    {found.entries.map((item) => (
                      <HistoryRow
                        key={item.entry.id}
                        item={item}
                        today={today}
                        lit={item.entry.day === flash}
                        onOpen={() => setEntryPage({ day: item.entry.day, dayLocked: true })}
                      />
                    ))}
                  </ul>
                )}
              </>
            ) : tab === 'targets' ? (
              found.entries.length === 0 ? (
                <EmptyTab>Log your first set to see the weights that would beat it.</EmptyTab>
              ) : (
                <TargetsList entries={entries} weightStepKg={weightStepKg} />
              )
            ) : found.entries.length === 0 && goal === 'no-goal' ? (
              <EmptyTab>Log your first set, then set a goal to work towards.</EmptyTab>
            ) : (
              goal && (
                <GoalsTab
                  exerciseGoal={goal}
                  today={today}
                  onEdit={() => setGoalPageOpen(true)}
                  onRemove={() => {
                    if (!window.confirm('Remove this goal? You can set a new goal later.')) return
                    removeGoal(store, found.exercise.id).catch((error) => console.error('Removing the goal failed', error))
                  }}
                />
              )
            )}
          </ExerciseTabs>
        )}
      </PushedScreen>
      {found && entryPage && (
        <EntryPage
          store={store}
          exerciseId={found.exercise.id}
          entries={entries}
          startDay={entryPage.day}
          dayLocked={entryPage.dayLocked}
          today={today}
          weightStepKg={weightStepKg}
          onClosed={(savedDay) => {
            setEntryPage(undefined)
            setFlash(savedDay)
            // Show the saved row lighting up, whichever tab was open.
            if (savedDay) setTab('progress')
          }}
        />
      )}
      {found && goalPageOpen && goal && (
        <GoalSettingsPage
          store={store}
          exerciseId={found.exercise.id}
          entries={entries}
          goal={goal === 'no-goal' ? undefined : goal.goal}
          today={today}
          onClosed={() => setGoalPageOpen(false)}
        />
      )}
    </>
  )
}

interface HistoryRowProps {
  item: LogEntry
  today: Day
  lit: boolean
  // Tapped: opens the entry page to edit this entry.
  onOpen: () => void
}

function HistoryRow({ item: { entry, estimated1RM }, today, lit, onOpen }: HistoryRowProps) {
  return (
    // Lit up (just saved): tint at once, then fades back once it's no longer lit.
    // The tint spans the full width; the separator stays inset on the left.
    <li
      className={`relative col-span-full grid grid-cols-subgrid transition-colors ease-out after:absolute after:right-0 after:bottom-0 after:left-5 after:h-px after:bg-separator last:after:hidden ${lit ? 'bg-tint/15 duration-0' : 'duration-700'}`}
    >
      <button
        onClick={onOpen}
        className="col-span-full grid min-h-11 grid-cols-subgrid items-baseline py-3 text-left transition-opacity duration-150 ease-out active:opacity-70 active:duration-0"
      >
        <span className="pl-5 text-right text-body">
          {formatWeight(entry.weightKg)}
          <Kg />
        </span>
        <span className="pl-2 text-body text-label-secondary">× {entry.reps}</span>
        <span aria-hidden />
        <span className="pl-4 text-right text-headline">
          {formatEstimate(estimated1RM)}
          <Kg />
        </span>
        <span className="pr-5 pl-4 text-right text-subhead text-label-secondary">{dayLabel(entry.day, today)}</span>
      </button>
    </li>
  )
}

// One row per rep count; the gain is relative to the latest estimated 1RM.
function TargetsList({ entries, weightStepKg }: { entries: readonly Entry[]; weightStepKg: WeightStepKg }) {
  const table = targets(entries, weightStepKg)
  if (!table) return null
  return (
    <>
      <p className="mt-4 px-5 text-subhead text-label-secondary">
        Your latest estimated 1RM is {formatEstimate(table.beat)} kg. Each target beats it.
      </p>
      <table className="mt-2 w-full table-fixed border-collapse tabular-nums">
        <colgroup>
          <col className="w-[15%]" />
          <col className="w-[31%]" />
          <col className="w-[27%]" />
          <col className="w-[27%]" />
        </colgroup>
        <thead>
          <tr className="border-b border-separator text-footnote text-label-secondary">
            <th scope="col" className="py-2 pl-5 text-left font-normal">Reps</th>
            <th scope="col" className="py-2 pr-2 text-right font-normal">Load</th>
            <th scope="col" className="py-2 pr-2 text-right font-normal">1RM</th>
            <th scope="col" className="py-2 pr-5 text-right font-normal">Gain</th>
          </tr>
        </thead>
        <tbody>
          {table.targets.map((target) => {
            const estimate = estimate1RM(target.weightKg, target.reps)
            return (
              <tr key={target.reps} className="h-11 border-b border-separator last:border-b-0">
                <th scope="row" className="py-2 pl-5 text-left text-subhead font-normal">
                  {target.reps}
                </th>
                <td className="py-2 pr-2 text-right text-headline">
                  {formatWeight(target.weightKg)}
                  <Kg />
                </td>
                <td className="py-2 pr-2 text-right text-subhead">
                  {formatEstimate(estimate)}
                  <Kg />
                </td>
                <td className="py-2 pr-5 text-right text-subhead text-label-secondary">
                  {formatChange(estimate - table.beat).text}
                  <Kg />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </>
  )
}

// A tab with nothing to show yet: a short line under the title.
function EmptyTab({ children }: { children: ReactNode }) {
  return <p className="mt-4 px-5 text-subhead text-label-secondary">{children}</p>
}
