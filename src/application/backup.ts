import { buildBackup, type BackupData } from '../domain/backup'
import type { LogbookStore } from './logbookStore'

// Every exercise in the user's order, each with its entries and its Goal if it has one. The caller passes the export time.
export async function exportBackup(store: LogbookStore, exportedAt: Date): Promise<BackupData> {
  const exercises = await store.listExercises()
  const withData = await Promise.all(
    exercises.map(async (exercise) => ({
      exercise,
      entries: await store.listEntries(exercise.id),
      goal: await store.getGoal(exercise.id),
    })),
  )
  return buildBackup(withData, exportedAt)
}

// Replaces all the user's exercises, entries and Goals with a Backup's, in one step. Give it a Backup that
// parseBackup has checked: it doesn't check again.
export function importBackup(store: LogbookStore, backup: BackupData): Promise<void> {
  return store.replaceAll(backup.exercises)
}
