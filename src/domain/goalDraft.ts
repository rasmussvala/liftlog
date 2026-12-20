// Goal settings' draft: the Goal as the page opened it, and as picked so far. Pure, so the page stays thin.
import { addMonths } from './day'
import type { Day, Entry } from './entry'
import { withDefaultRate } from './forecast'
import { goalView, newGoal, type Goal, type GoalView, type TrainingLevel } from './goal'

export interface GoalDraft {
  // What the page opened with: the Goal being edited, or a new Goal's defaults.
  opened: Goal
  // What's picked now. Its start day is the opened one's: goal settings never change it.
  goal: Goal
}

// One change in goal settings: a slider, a Training level chip, the Trend switch, or reset.
export type GoalDraftEdit =
  | { goalKg: number }
  // The date slider: whole months from today.
  | { months: number; today: Day }
  | { trainingLevel: TrainingLevel }
  | { useTrend: boolean }
  // Back to the default rate (withDefaultRate), given the Trend, if there is one.
  | { resetRate: true; trend: number | undefined }

// The draft for editing `goal`, or for a new Goal on the defaults when there's none. Undefined with neither a Goal
// nor entries: a new Goal needs a start.
export function openGoalDraft(goal: Goal | undefined, entries: readonly Entry[], today: Day): GoalDraft | undefined {
  const opened = goal ?? newGoal(entries, today)
  return opened && { opened, goal: opened }
}

// The draft after one edit. The goal date only changes when the date slider moves, so an edit that leaves it alone
// keeps the stored date, even one already passed.
export function editGoalDraft(draft: GoalDraft, edit: GoalDraftEdit): GoalDraft {
  const { goal } = draft
  if ('months' in edit) return { ...draft, goal: { ...goal, goalDate: addMonths(edit.today, edit.months) } }
  if ('resetRate' in edit) return { ...draft, goal: withDefaultRate(goal, edit.trend) }
  return { ...draft, goal: { ...goal, ...edit } }
}

// Something differs from what the page opened with, so leaving asks first.
export function goalDraftChanged({ opened, goal }: GoalDraft): boolean {
  return (
    goal.goalKg !== opened.goalKg ||
    goal.goalDate !== opened.goalDate ||
    goal.trainingLevel !== opened.trainingLevel ||
    goal.useTrend !== opened.useTrend
  )
}

// What goal settings show for the draft: goalView, with the goal weight slider kept on the bounds it opened with, so
// its ends and the Forecast's markers never move under the thumb. Undefined with no entries.
export function goalDraftView(draft: GoalDraft, entries: readonly Entry[], today: Day): GoalView | undefined {
  return goalView(draft.goal, entries, today, draft.opened.goalKg)
}
