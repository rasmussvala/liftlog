import type { Day } from '../domain/entry'
import { goalView, validateGoal, type Goal, type GoalView } from '../domain/goal'
import type { LogbookStore } from './logbookStore'

export interface ExerciseGoal {
  goal: Goal
  // Undefined when the exercise has no entries left: the Goal is kept, but there's nothing to measure.
  view: GoalView | undefined
}

// An exercise's Goal and what the Goals tab shows for it. 'no-goal' when it has none, 'not-found' when there's
// no exercise with this id.
export async function exerciseGoal(
  store: LogbookStore,
  exerciseId: number,
  today: Day,
): Promise<ExerciseGoal | 'no-goal' | 'not-found'> {
  if (!(await store.getExercise(exerciseId))) return 'not-found'
  const goal = await store.getGoal(exerciseId)
  if (!goal) return 'no-goal'
  return { goal, view: goalView(goal, await store.listEntries(exerciseId), today) }
}

// What goal settings change. The start day isn't among them: it's set once.
export type GoalInput = Omit<Goal, 'startDay'>

// Sets or edits an exercise's Goal, and returns it as stored. A new Goal starts today; an edit keeps its start day.
// Refuses an exercise with no entries (a Goal needs a start) and a Goal validateGoal wouldn't accept: goal settings
// never send either.
export async function saveGoal(store: LogbookStore, exerciseId: number, input: GoalInput, today: Day): Promise<Goal> {
  if (!(await store.getExercise(exerciseId))) throw new RangeError(`No exercise ${exerciseId} to set a Goal on`)
  if ((await store.listEntries(exerciseId)).length === 0) throw new RangeError("Can't set a Goal with no entries")
  const existing = await store.getGoal(exerciseId)
  const goal = { ...input, startDay: existing?.startDay ?? today }
  const problem = validateGoal(goal)
  if (problem) throw new RangeError(`Not a valid Goal: ${problem}`)
  await store.saveGoal(exerciseId, goal)
  return goal
}

// Removes an exercise's Goal. Setting a new one starts again from that day.
export function removeGoal(store: LogbookStore, exerciseId: number): Promise<void> {
  return store.deleteGoal(exerciseId)
}
