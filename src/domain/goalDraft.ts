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
  // The furthest the goal date slider's end has reached since the page opened. It only grows, so a heavier goal
  // stretches the slider and a lighter one doesn't pull it back under the thumb; reopening starts afresh.
  maxMonths: number
}

// One change in goal settings: a slider, a Training level chip, the Trend switch, or reset.
export type GoalDraftEdit =
  | { goalKg: number }
  // The date slider: whole months from today.
  | { months: number }
  | { trainingLevel: TrainingLevel }
  | { useTrend: boolean }
  // Back to the default rate (withDefaultRate), given the Trend, if there is one.
  | { resetRate: true; trend: number | undefined }

// The draft for editing `goal`, or for a new Goal on the defaults when there's none. Undefined with neither a Goal
// nor entries: a new Goal needs a start.
export function openGoalDraft(goal: Goal | undefined, entries: readonly Entry[], today: Day): GoalDraft | undefined {
  const opened = goal ?? newGoal(entries, today)
  return opened && { opened, goal: opened, maxMonths: goalView(opened, entries, today)?.sliders.maxMonths ?? 0 }
}

// The draft after one edit, on today's entries. The goal date only changes when the date slider moves, so an edit
// that leaves it alone keeps the stored date, even one already passed.
export function editGoalDraft(draft: GoalDraft, edit: GoalDraftEdit, entries: readonly Entry[], today: Day): GoalDraft {
  const goal = edited(draft.goal, edit, today)
  const grown = goalDraftView({ ...draft, goal }, entries, today)?.sliders.maxMonths
  return { ...draft, goal, maxMonths: grown ?? draft.maxMonths }
}

function edited(goal: Goal, edit: GoalDraftEdit, today: Day): Goal {
  if ('months' in edit) return { ...goal, goalDate: addMonths(today, edit.months) }
  if ('resetRate' in edit) return withDefaultRate(goal, edit.trend)
  return { ...goal, ...edit }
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

// What goal settings show for the draft: goalView, with the goal weight slider kept on the bounds it opened with and
// the date slider's end never short of how far it has grown, so neither moves back under its thumb. Undefined with no
// entries.
export function goalDraftView(draft: GoalDraft, entries: readonly Entry[], today: Day): GoalView | undefined {
  return goalView(draft.goal, entries, today, { kg: draft.opened.goalKg, maxMonths: draft.maxMonths })
}
