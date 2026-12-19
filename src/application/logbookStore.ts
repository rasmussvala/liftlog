import type { BackupExercise } from '../domain/backup'
import type { Entry } from '../domain/entry'
import type { Exercise } from '../domain/exercise'
import type { Goal } from '../domain/goal'

// The only port: how use cases reach storage. Dexie is its only adapter (ADR 0004).
export interface LogbookStore {
  // By position: the user's order on Home.
  listExercises(): Promise<Exercise[]>
  // Undefined when there's no exercise with this id.
  getExercise(id: number): Promise<Exercise | undefined>
  // Stores a new exercise at the end (the position after the last one) and returns it.
  // Takes the name as given: the use case checks it.
  addExercise(name: string): Promise<Exercise>
  renameExercise(id: number, name: string): Promise<void>
  // Removes an exercise, its entries and its Goal atomically. An unknown id does nothing.
  deleteExercise(id: number): Promise<void>
  // Writes every exercise position in the given order atomically.
  reorderExercises(ids: number[]): Promise<void>
  // One exercise's entries, oldest day first.
  listEntries(exerciseId: number): Promise<Entry[]>
  // Rejects a second entry for the same exercise and day (ADR 0001).
  addEntry(entry: Omit<Entry, 'id'>): Promise<Entry>
  // Changes what an entry records. Its exercise and day never change.
  updateEntry(id: number, values: Pick<Entry, 'weightKg' | 'reps'>): Promise<void>
  // Removes an entry. An unknown id does nothing.
  deleteEntry(id: number): Promise<void>
  // An exercise's Goal: at most one. Undefined when it has none.
  getGoal(exerciseId: number): Promise<Goal | undefined>
  // Stores an exercise's Goal, replacing the one it had. Takes the Goal as given: the use case checks it.
  saveGoal(exerciseId: number, goal: Goal): Promise<void>
  // Removes an exercise's Goal. One with none does nothing.
  deleteGoal(exerciseId: number): Promise<void>
  // Replaces every exercise and entry with these, in one transaction: if anything fails, the old data
  // stays, and every Goal is removed. Exercises get new ids and positions in the order given, and their entries link to the new
  // ids. Starter exercises are never added. Takes the exercises as given: the caller checks them.
  replaceAll(exercises: BackupExercise[]): Promise<void>
}
