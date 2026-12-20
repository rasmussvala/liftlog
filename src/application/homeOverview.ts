import type { Exercise } from '../domain/exercise'
import { goalProgress, type GoalProgress } from '../domain/goal'
import { currentEstimate, type CurrentEstimate } from '../domain/progress'
import type { LogbookStore } from './logbookStore'

export interface HomeItem {
  exercise: Exercise
  // Latest entry, its estimated 1RM and the change since the previous entry. Undefined with no entries.
  current: CurrentEstimate | undefined
  // How many entries the exercise has: the delete alert names them.
  entryCount: number
  // How far its Goal has come, measured from the latest entry. Undefined with no Goal, or a Goal but no entries.
  goalProgress: GoalProgress | undefined
}

// One item per exercise, in the user's order. What Home shows.
export async function homeOverview(store: LogbookStore): Promise<HomeItem[]> {
  const exercises = await store.listExercises()
  return Promise.all(
    exercises.map(async (exercise) => {
      const [entries, goal] = await Promise.all([store.listEntries(exercise.id), store.getGoal(exercise.id)])
      const current = currentEstimate(entries)
      return {
        exercise,
        current,
        entryCount: entries.length,
        goalProgress: goal && current ? goalProgress(goal.goalKg, current.estimated1RM) : undefined,
      }
    }),
  )
}
