import type { BackupExercise } from '../../domain/backup'
import { STARTER_EXERCISES } from '../../domain/exercise'

export type DevDataScenario = 'demo' | 'worst' | 'empty' | 'one' | '1000'

// Test data stays in a separate, dev-only IndexedDB database so it cannot overwrite the user's logbook.
export function makeDevData(scenario: DevDataScenario): BackupExercise[] {
  switch (scenario) {
    case 'demo':
      return STARTER_EXERCISES.map((name, index) => ({
        name,
        entries: [
          { day: daysAgo(21), weightKg: 50 + index * 10, reps: 5 },
          { day: daysAgo(14), weightKg: 52.5 + index * 10, reps: 5 },
          { day: daysAgo(7), weightKg: 55 + index * 10, reps: 5 },
          { day: daysAgo(0), weightKg: 57.5 + index * 10, reps: 5 },
        ],
      }))
    case 'worst':
      return [
        {
          name: 'Paused wide-grip low-bar box squat tempo',
          entries: Array.from({ length: 1000 }, (_, index) => {
            const ago = 999 - index
            const weightKg = Math.round((0.01 + (index / 999) * 999.98) * 100) / 100
            return { day: daysAgo(ago), weightKg, reps: index === 999 ? 12 : 1 + (index % 12) }
          }),
        },
        { name: 'Aleksandra Wiśniewska-Kowalczyk', entries: [{ day: daysAgo(0), weightKg: 999.99, reps: 12 }] },
        { name: 'Đặng Thị Ngọc Hân', entries: [{ day: daysAgo(1), weightKg: 0.01, reps: 1 }] },
        { name: '王秀英', entries: [{ day: daysAgo(2), weightKg: 100, reps: 8 }] },
        { name: '🦊 Fox', entries: [{ day: daysAgo(3), weightKg: 20, reps: 12 }] },
        { name: 'J', entries: [] },
      ]
    case 'empty':
      return []
    case 'one':
      return [{ name: 'J', entries: [{ day: daysAgo(0), weightKg: 0.01, reps: 1 }] }]
    case '1000':
      return Array.from({ length: 1000 }, (_, index) => ({
        name: `Lift variation ${String(index + 1).padStart(4, '0')}`,
        entries: index % 50 === 0 ? [{ day: daysAgo(index % 365), weightKg: 100 + (index % 10) * 5, reps: 5 }] : [],
      }))
  }
}

function daysAgo(days: number): string {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() - days)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
