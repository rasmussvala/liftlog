import { describe, expect, it } from 'vitest'
import type { Entry } from './entry'
import { goalView, type Goal } from './goal'
import { editGoalDraft, goalDraftView, openGoalDraft, type GoalDraft } from './goalDraft'

// The ▼ markers in goal settings: tapping one sets that slider to the Forecast, and then the goal matches it.
// 1-rep entries unless given, so each entry's Estimated 1RM is its weight.
const entry = (day: string, weightKg: number, reps = 1): Entry => ({ id: 0, exerciseId: 1, day, weightKg, reps })

describe('tapping a forecast marker', () => {
  // A user's Squat: 2-rep sets, a Trend of about 5.5 kg a month.
  const squat = [entry('2026-10-31', 70, 2), entry('2026-11-01', 75, 2), entry('2026-11-14', 72.5, 2), entry('2026-12-16', 80, 2)]
  const flat = [entry('2026-12-10', 100)]
  const steep = [entry('2026-11-21', 50), entry('2026-12-05', 75), entry('2026-12-19', 100)]
  const startingGoals = [
    ...[100, 105, 120, 140].flatMap((goalKg) =>
      (['beginner', 'intermediate', 'advanced'] as const).flatMap((trainingLevel) =>
        [1, 3, 6, 9, 14].map((months) => ({ entries: flat, goalKg, months, trainingLevel, useTrend: false })),
      ),
    ),
    ...[90, 100, 112.5, 130].flatMap((goalKg) =>
      [1, 4, 6, 7, 12].map((months) => ({ entries: squat, goalKg, months, trainingLevel: 'intermediate' as const, useTrend: true })),
    ),
    // A steep Trend, about 54 kg a month, whose forecast can pass the slider's 200 kg end.
    ...[110, 150, 200].flatMap((goalKg) =>
      [1, 6, 12].map((months) => ({ entries: steep, goalKg, months, trainingLevel: 'intermediate' as const, useTrend: true })),
    ),
  ]
  const open = ({ entries, goalKg, months, trainingLevel, useTrend }: (typeof startingGoals)[number]) => {
    const draft = openGoalDraft(undefined, entries, '2026-12-20')!
    const goalDate = editGoalDraft(draft, { months }, entries, '2026-12-20').goal.goalDate
    return { draft: { ...draft, goal: { ...draft.goal, goalKg, goalDate, trainingLevel, useTrend } }, entries }
  }
  const viewOf = (goalToView: Goal, entries: readonly Entry[]) => goalView(goalToView, entries, '2026-12-20')!

  it('settles the Squat in one tap on the weight marker: 112.5 kg by June 2027', () => {
    const { draft, entries } = open({ entries: squat, goalKg: 100, months: 6, trainingLevel: 'intermediate', useTrend: true })
    const tapped = editGoalDraft(draft, { goalKg: viewOf(draft.goal, entries).forecast.reachedKg! }, entries, '2026-12-20')
    expect(tapped.goal.goalKg).toBe(112.5)
    expect(viewOf(tapped.goal, entries).forecast.differs).toBe(false)
  })

  it('settles the Squat in one tap on the date marker: 100 kg by March 2027', () => {
    const { draft, entries } = open({ entries: squat, goalKg: 100, months: 6, trainingLevel: 'intermediate', useTrend: true })
    const months = viewOf(draft.goal, entries).forecast.monthsToGoal!
    const tapped = editGoalDraft(draft, { months }, entries, '2026-12-20')
    expect(viewOf(tapped.goal, entries).forecast.differs).toBe(false)
  })

  // Taps only the markers goal settings show, as goal settings show them.
  const markersOf = (draft: GoalDraft, entries: readonly Entry[]) => goalDraftView(draft, entries, '2026-12-20')!.forecast

  it.each(startingGoals)('leaves nothing to tap after the weight marker ($goalKg kg, $months months, $trainingLevel)', (start) => {
    const { draft, entries } = open(start)
    const { kg } = markersOf(draft, entries).markers
    if (kg === undefined) return
    const tapped = editGoalDraft(draft, { goalKg: kg }, entries, '2026-12-20')
    expect(markersOf(tapped, entries).differs).toBe(false)
  })

  it.each(startingGoals)('leaves nothing to tap after the date marker ($goalKg kg, $months months, $trainingLevel)', (start) => {
    const { draft, entries } = open(start)
    const { months } = markersOf(draft, entries).markers
    if (months === undefined) return
    const tapped = editGoalDraft(draft, { months }, entries, '2026-12-20')
    expect(markersOf(tapped, entries).differs).toBe(false)
  })

  describe('with a forecast past the end of the goal weight slider', () => {
    it('shows no weight marker, only the date marker, which settles it in one tap', () => {
      const { draft, entries } = open({ entries: steep, goalKg: 150, months: 12, trainingLevel: 'intermediate', useTrend: true })
      const { markers, reachedKg } = markersOf(draft, entries)
      expect(reachedKg).toBeGreaterThan(200)
      expect(markers.kg).toBeUndefined()
      const tapped = editGoalDraft(draft, { months: markers.months! }, entries, '2026-12-20')
      expect(markersOf(tapped, entries).differs).toBe(false)
    })

    it('never matches a goal at that end', () => {
      const { draft, entries } = open({ entries: steep, goalKg: 200, months: 12, trainingLevel: 'intermediate', useTrend: true })
      expect(markersOf(draft, entries)).toMatchObject({ differs: true, markers: { kg: undefined } })
    })
  })

  describe('with a goal weight that stretched the slider when goal settings opened', () => {
    // 300 kg on a current of 100: the slider runs to 300 kg, not 200, for as long as goal settings stay open.
    const stretched = { entries: steep, goalKg: 300, months: 3, trainingLevel: 'intermediate' as const, useTrend: true }

    it('keeps the slider and the forecast on the stretched bounds as the thumb moves back inside', () => {
      const { draft, entries } = open(stretched)
      const opened = { ...draft, opened: draft.goal }
      const moved = editGoalDraft(opened, { goalKg: 150 }, entries, '2026-12-20')
      const { sliders, forecast } = goalDraftView(moved, entries, '2026-12-20')!
      expect(sliders.maxKg).toBe(300)
      // 245 kg in 3 months: past the 200 kg a fresh slider would end at, but on this one.
      expect(forecast.markers.kg).toBe(245)
      const tapped = editGoalDraft(moved, { goalKg: forecast.markers.kg! }, entries, '2026-12-20')
      expect(markersOf(tapped, entries).differs).toBe(false)
    })
  })

  describe('with a goal date already passed', () => {
    const today = '2026-12-20'
    const passed = { goalKg: 120, goalDate: '2026-11-01', startDay: '2026-06-01', trainingLevel: 'beginner', useTrend: false } as const

    it('differs, with only the date marker to tap: a weight by a past date means nothing', () => {
      const { forecast } = goalView(passed, flat, today)!
      expect(forecast).toMatchObject({ reachedKg: undefined, differs: true })
      expect(forecast.monthsToGoal).toBeDefined()
    })

    it('still differs when the forecast month is the thumb\'s 1 month', () => {
      // 102.5 kg at the beginner pace is a month away, where the passed date's thumb sits.
      const { forecast } = goalView({ ...passed, goalKg: 102.5 }, flat, today)!
      expect(forecast).toMatchObject({ monthsToGoal: 1, differs: true })
    })

    it('settles in one tap on the date marker', () => {
      const draft = openGoalDraft(passed, flat, today)!
      const tapped = editGoalDraft(draft, { months: goalView(passed, flat, today)!.forecast.monthsToGoal! }, flat, today)
      expect(goalView(tapped.goal, flat, today)!.forecast.differs).toBe(false)
    })
  })
})
