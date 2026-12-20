import { describe, expect, it } from 'vitest'
import type { Entry } from './entry'
import { goalView, type Goal } from './goal'

// What goal settings say about a Forecast past the sliders' ends. 1-rep entries, so each entry's Estimated 1RM is its weight.
const entry = (day: string, weightKg: number): Entry => ({ id: 0, exerciseId: 1, day, weightKg, reps: 1 })
const today = '2026-12-19'
const flat = [entry('2026-12-10', 100)]
const goal = (values: Partial<Goal>): Goal => ({
  goalKg: 120,
  goalDate: '2027-12-19',
  startDay: '2026-12-01',
  trainingLevel: 'intermediate',
  useTrend: false,
  ...values,
})
const forecastOf = (values: Partial<Goal>, entries: readonly Entry[] = flat) => goalView(goal(values), entries, today)!.forecast

describe('a goal out of reach', () => {
  it('names the slowest faster Training level that gets there within 30 years', () => {
    // From 100 kg, 125 kg takes Intermediate 13 years, so it's the one to suggest over Beginner.
    expect(forecastOf({ goalKg: 125, trainingLevel: 'advanced' })).toMatchObject({ outOfReach: true, fasterLevel: 'intermediate' })
    // 200 kg only Beginner reaches, in about 14½ years.
    expect(forecastOf({ goalKg: 200, trainingLevel: 'advanced' }).fasterLevel).toBe('beginner')
    expect(forecastOf({ goalKg: 200 }).fasterLevel).toBe('beginner')
  })

  it('names no Training level when none gets there, or the goal is in reach', () => {
    expect(forecastOf({ goalKg: 300 })).toMatchObject({ outOfReach: true, fasterLevel: undefined })
    expect(forecastOf({ goalKg: 200, trainingLevel: 'beginner' })).toMatchObject({ outOfReach: false, fasterLevel: undefined })
  })

  it('names a Training level faster than a slow Trend', () => {
    // About 0.4 kg a month: slower than Intermediate, faster than Advanced.
    const slow = [entry('2026-11-21', 100), entry('2026-12-05', 100.2), entry('2026-12-19', 100.4)]
    expect(forecastOf({ goalKg: 125, useTrend: true }, slow)).toMatchObject({ usingTrend: true, fasterLevel: 'intermediate' })
  })

  it('is past the date slider’s end, with no date marker', () => {
    const forecast = forecastOf({ goalKg: 300 })
    expect(forecast.pastEnd).toEqual({ kg: false, months: true })
    expect(forecast.markers.months).toBeUndefined()
  })
})

describe('a forecast weight past the goal weight slider', () => {
  it('is past its end, with no weight marker', () => {
    // A steep Trend, about 54 kg a month: 12 months out it's far past the slider's 200 kg end.
    const steep = [entry('2026-11-21', 50), entry('2026-12-05', 75), entry('2026-12-19', 100)]
    const forecast = forecastOf({ goalKg: 110, useTrend: true }, steep)
    expect(forecast.pastEnd).toEqual({ kg: true, months: false })
    expect(forecast.markers.kg).toBeUndefined()
  })
})
