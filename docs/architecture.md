# Architecture

Three layers. Imports only point inward, and lint fails CI if they don't. Why: [ADR 0004](adr/0004-clean-architecture-with-one-store-port.md). Terms: [GLOSSARY.md](../GLOSSARY.md).

```
src/
  domain/        pure rules. Imports nothing from the app or any framework.
  application/   use cases + the LogbookStore port. Imports only domain/.
  adapters/      Dexie, React screens, router, chart, file download.
  main.tsx       composition root: creates the Dexie store, asks the browser to keep storage, hands the store to the UI.
```

## Where code goes

| You're writing… | It goes in |
|---|---|
| A rule about exercises, entries or Goals, a calculation, the backup file format | `domain/` |
| Something the user can do (log an entry, import a backup) | `application/` |
| Anything that imports Dexie, React or a browser API | `adapters/` |

## Modules

### domain/

| Module | Exports |
|---|---|
| `exercise.ts` | `Exercise` (with its `position` on Home), `STARTER_EXERCISES`, `validateExerciseName(name, otherNames)`: the trimmed name, or `blank` / `too-long` / `taken` |
| `entry.ts` | `Entry`, `Day` (`"2026-10-31"`, the user's local date), `isCalendarDay(value)`, `validateEntry(weightText, repsText)`: the parsed values or a problem code per field |
| `progress.ts` | `estimate1RM(weightKg, reps)`, `currentEstimate(entries) → { latest, estimated1RM, change }`, `progress(entries) → { day, estimated1RM }[]` (oldest first, for the chart), `targets(entries, weightStepKg) → { beat, targets: { reps, weightKg }[] }` (one Target per rep count, 1–12) |
| `day.ts` | Day and month arithmetic: `dayNumber` / `dayFromNumber` (a Day as whole days since 1970-01-01), `addMonths(day, months)`, `monthsBetween(from, to)` and `DAYS_PER_MONTH` |
| `weightStep.ts` | Available `WeightStepKg` options, the 2.5 kg default, and `stepWeight(weightKg, direction, weightStepKg)` |
| `progressChart.ts` | The progress chart's model. `TimeSpan` (`M` / `6M` / `Y` / `All`), `openingTimeSpan(entries, today)`, `chartModel(entries, today, timeSpan, offset)`: for a period (0 = the current one), the window as day numbers, its entries, Best, the change, the header's dates, the y-axis `scale` and `maxOffset`. Also `chartPoints`, `timeSpanLength`, `windowAt` |
| `goal.ts` | `Goal` (`goalKg` in 2.5 kg steps, `goalDate`, `startDay`, `trainingLevel`, `useTrend`), `TrainingLevel` / `TRAINING_LEVELS`, `GOAL_STEP_KG`, `validateGoal(goal)`: a problem code or nothing, `newGoal(entries, today)`: the default for a new Goal (about 15% above current, 6 months out, on the default rate), `goalView(goal, entries, today, reach?) → { start, current, share, reached, kgToGo, datePassed, sliders, forecast, chart }`: what the Goals tab and goal settings show (start from the latest entry on or before `startDay`, else the earliest; `share` is current ÷ goal weight, clamped to 0–1; `datePassed` once today is after the goal date and it isn't reached; the goal weight slider runs from current rounded down (at least 2.5 kg) to 100 kg above it or twice current, stretched to reach a goal weight outside that and `reach.kg`; the date slider reaches past the forecast month in whole years, 2 to 30 (all 30 when the forecast is out of reach), with its thumb at 1 month for a date before today (`dateBeforeToday`) and at the end for one past 30 years, and never short of `reach.maxMonths`; `forecast` from `goalForecast`; `chart` from `goalChart`), or undefined with no entries, `goalProgress(goalKg, current) → { share, reached }`: how far a Goal has come, as `goalView` and Home both measure it, `goalPercent(share)`: that share as a whole percentage, rounded down |
| `goalChart.ts` | The Goals tab chart's model, `goalChart(goal, start, points, today)`, called by `goalView`: the x-axis from `startDay` to the goal date (or today, if later), the y-axis from the start to the goal stretched to fit progress, its `ticks` (the start, the goal and round values more than 20% of the span from both), the curved `plan`, the `range` at 0.5× and 1.5× of the planned gain with its ends, and `progress` since the start (from the first entry when the Goal was set before any), as day numbers and kg |
| `forecast.ts` | The Forecast (docs/research/strength-gain-rates.md), `goalForecast(goal, entries, today, sliders)`, called by `goalView`: the `trend` (least squares over the last 84 days, in kg a month; none with under 3 entries, a span under 28 days or no rise), whether the Goal is `usingTrend`, the rate in use (`kgPerMonth`), the weight reached by the goal date (`reachedKg`) and the month the goal weight is reached (`monthsToGoal`, rounded to the goal weight step as `reachedKg` is; none past 30 years or once it's reached), `outOfReach` (the goal weight is still ahead and the Forecast doesn't get there within 30 years), `fasterLevel` (out of reach, the slowest Training level faster than the pace in use that gets there), `markers` (where each ▼ marker sits, or none when its thumb is already there, the goal matches, or the forecast weight is past the slider's ends), `pastEnd` (the Forecast is past the goal weight slider's end, or out of reach of the date slider's) and `differs` (there's a marker to tap: one tap on either makes the goal match) and `isDefaultRate`. `withDefaultRate(goal, trend)`: the Trend if there is one, else Intermediate. `trendKgPerMonth(entries, today)` |
| `goalDraft.ts` | Goal settings' draft: `openGoalDraft(goal, entries, today)` (the Goal to edit, or `newGoal`'s defaults), `editGoalDraft(draft, edit, entries, today)` (a slider, a Training level, the Trend switch, or reset to the default rate; the draft keeps the furthest the date slider's end has reached, `maxMonths`), `goalDraftChanged(draft)` (whether Back asks first) and `goalDraftView(draft, entries, today)` (`goalView` with the goal weight slider kept on the bounds it opened with and the date slider's end only growing while the page is open) |
| `gainCurve.ts` | How gains slow (docs/research/strength-gain-rates.md): `SLOWDOWN_MONTHS`, `gainAfter(months, kgPerMonth)` and its inverse `monthsToGain(kg, kgPerMonth)` for the Forecast, and `planShare(months, totalMonths)`, the share of the Plan's gain along the log curve |
| `backup.ts` | `BackupData` (the version-2 file, ADR 0002: `{ version: 2, exportedAt, exercises: [{ name, entries: [{ day, weightKg, reps }], goal? }] }`, where `goal` is `{ goalKg, goalDate, startDay, trainingLevel, useTrend }`), `buildBackup(logbook, exportedAt)`, `serializeBackup(data)`, `backupFileName(day)`, `parseBackup(json)`: upgrades an older version (a version-1 file has no goals), checks the whole file against the app's own rules (each goal with `validateGoal`), and gives the Backup with its counts and export date, or one problem code |

### application/

| Module | Exports |
|---|---|
| `logbookStore.ts` | `LogbookStore`: the only port. Exercises: `listExercises` (by position), `getExercise`, `addExercise`, `renameExercise`, `deleteExercise` (with entries and Goal, atomically), `reorderExercises`. Entries: `listEntries`, `addEntry`, `updateEntry`, `deleteEntry`. Goals: `getGoal`, `saveGoal` (insert or replace: at most one per exercise), `deleteGoal`. All: `replaceAll` (a Backup's exercises, entries and Goals, in one transaction; Goals not in it are removed) |
| `homeOverview.ts` | `homeOverview(store)`: one item per exercise, in the user's order, with its current estimate, `entryCount` and `goalProgress` (undefined with no Goal, or no entries), for Home |
| `exercises.ts` | `listExercises`, `addExercise`, `renameExercise`, `deleteExercise` (deletes its entries too), `moveExercise(store, id, toIndex)` |
| `entries.ts` | `exerciseLog(store, id) → { exercise, entries } \| 'not-found'` (entries newest first, each with its estimated 1RM), `saveEntry(store, input, today)` (adds, or updates the day's entry), `deleteEntry(store, id)` |
| `goals.ts` | `exerciseGoal(store, id, today) → { goal, view } \| 'no-goal' \| 'not-found'` (`view` undefined with no entries), `saveGoal(store, id, input, today)` (a new Goal starts today, an edit keeps `startDay`; refuses no entries and an invalid Goal), `removeGoal(store, id)` |
| `backup.ts` | `exportBackup(store, exportedAt)`: every exercise in the user's order with its entries and Goal, as `BackupData`. `importBackup(store, backup)`: replaces everything with a Backup `parseBackup` has checked |

Use cases are plain functions that take the store as their first argument. Anything time-dependent takes `today` as a parameter.

### adapters/

| Module | What it does |
|---|---|
| `dexie/dexieLogbookStore.ts` | The Dexie database (version 4 adds `goals`, keyed by exercise id) and `LogbookStore` implementation. The only module that imports Dexie (its test file does too) |
| `ui/router.ts` | Hash routing: `Route`, `useRoute()`, `href(route)`, `openScreen(route)`, `goHome()` ([ADR 0003](adr/0003-hash-routing.md)) |
| `ui/PushedScreen.tsx` | The layout for a screen opened from Home: slide-in, "‹ Lifts" back button, large title |
| `ui/CoverPage.tsx` | A full-screen page over a screen: slides up, header with its own buttons, no drag to dismiss |
| `ui/FloatingPlus.tsx` | `RoundPlus`, the round + on a tint button, and `FloatingPlus`, one fixed bottom-right: Add exercise on Home |
| `ui/ExerciseTabs.tsx` | The exercise screen's tabs: the selected tab's panel, then a fixed bottom bar with the tabs (Progress, Targets, Goals) in a translucent pill and a round + (Log entry) beside it. Solid under reduced transparency; no press scale under reduced motion |
| `ui/SegmentedControl.tsx` | A pill of equal segments with a sliding selection, accessible as tabs |
| `ui/press.ts` | `press`: the touch-down scale for pressables (the entry page and exercise page use it) |
| `ui/screens/HomeScreen.tsx` | The user's exercises, in their order. + opens New exercise; swipe a row left to edit or delete it; long-press and drag to reorder. A row whose exercise has a Goal shows its goal ring. The sort control (`HomeSortControl.tsx`) picks Manual or by latest workout date; drag works only in Manual |
| `ui/SwipeRow.tsx` | A list row that swipes left to show Edit and Delete |
| `ui/useReorder.ts` | Long-press and drag to reorder a list |
| `ui/physics.ts` | Spring, flick projection and rubber-banding for gestures |
| `ui/Kg.tsx` | The grey " kg" unit after a weight |
| `ui/format.ts` | Display formatting: day labels, dates (`dateLabel`, `monthYearLabel`, `shortMonthYearLabel`), counts (`countLabel`), how long ago (`agoLabel`), weights, 1RM, chart axis weights (`formatAxisWeight`), the Forecast's rate (`rateLabel`), Training level names (`TRAINING_LEVEL_LABELS`), change, entry warnings; `localToday()` |
| `ui/screens/ExerciseScreen.tsx` | One exercise in three tabs, on `ExerciseTabs` (always opens on Progress; saving an entry switches to it). Progress: the progress chart, then history newest first, where a row opens its entry to edit or delete. Targets: one row per rep count, to beat the latest entry, using the selected Weight step. Goals: `GoalsTab`, with goal settings over the screen. The bar's + opens Log entry. No entries: Progress shows the chart's empty frame and how to log, Targets and Goals ask for a first entry (Goals shows a kept Goal instead, which can be removed) |
| `ui/screens/GoalsTab.tsx` | The Goals tab: "Your strength goal", the goal weight as a large title with an edit button (and "Goal date passed" under it), `GoalProgress`, then a card with Current 1RM and Goal date, `GoalChart` and its legend with an info button for "How the forecast works"; a kept Goal with no entries (goal weight, goal date, "Log a set…" and Remove goal); or a card with Set goal |
| `ui/GoalSlider.tsx` | A goal settings slider: heading and value, the slider, its ends, an optional ▼ marker (or `'past-end'` when the Forecast is past the end) and an optional note. Its end springs as it grows, and its thumb springs to a tapped ▼ |
| `ui/forecastMarkerMotion.ts` | `useForecastMarker`: how a slider's ▼ moves: springing along the track, sliding off the end while fading when the Forecast passes it and back in from the end, and fading where it is when it goes or comes back for any other reason |
| `ui/RemoveGoalButton.tsx` | Remove goal, on the Goals tab and in goal settings: asks first with `confirm()`, then calls `onRemove` |
| `ui/TrainingLevelPicker.tsx` | Training level chips, the "Use my trend instead" switch (only with a Trend; the chips grey out while it's on), reset (when it differs from the default) and "About +X kg a month" ("Less than 0.1 kg a month" for a light lift) |
| `ui/ForecastInfo.tsx` | `ForecastInfoButton`: a button (styled by the caller) that opens the "How the forecast works" sheet with its sources |
| `ui/GoalChart.tsx` | The Goals tab's chart in SVG, with no chart library: the Range (clipped to the plot), the Plan, progress with hollow dots and today's ringed dot, gridlines with kg labels (the plot starts right of the widest, measured) and dates, and a one-sentence accessible summary |
| `ui/GoalProgress.tsx` | The progress meter: "N% of the way" and "X kg to go", or "Goal reached" |
| `ui/GoalRing.tsx` | Home's goal ring: a 44px ring around the goal percentage, or a check once reached |
| `ui/screens/GoalSettingsPage.tsx` | Set or edit a Goal, on a `CoverPage`: goal weight slider (2.5 kg steps) and goal date slider (whole months), each with a ▼ marker at the Forecast that moves it there, `TrainingLevelPicker`, "How the forecast works" and a note when the goal differs from the Forecast or is out of its reach (naming the weight ▼, a new date or a lighter goal, and `fasterLevel` if there is one). A goal date before today shows as passed until the date slider moves. The draft is `goalDraft.ts`'s. Done saves; Back asks "Discard changes?" only if something changed; Remove goal asks first |
| `ui/screens/EntryPage.tsx` | Log, edit or delete an entry, on a `CoverPage`. Weight +/- buttons use the selected Weight step. Opened from a history row, the day is locked |
| `ui/screens/ExercisePage.tsx` | New exercise / Edit exercise, on a `CoverPage`: the name, and Delete exercise when editing |
| `ui/screens/useEntryDraft.ts` | The entry page's form state: typed text, placeholders, steppers, warnings |
| `ui/screens/SettingsScreen.tsx` | Grouped lists: the device's Weight step preference, a Backup card (Export backup, with how long ago the last one was; Import backup, which checks the picked file, confirms and replaces everything) and About (Version, Build) |
| `ui/ProgressChart.tsx` | The progress chart, after Apple Health's: a Time span control, a fixed header, tap or hold-and-slide to read an entry, swipe sideways between periods. Shown for any number of entries |
| `ui/ChartPlot.tsx` | The chart's SVG drawing, with no chart library: gridlines, dated labels, the line and hollow dots |
| `ui/chartAxis.ts` | The chart's geometry and its dated vertical gridlines (weeks, months, quarters or years) |
| `ui/chartMotion.ts` | `useSpring` (the chart's and goal settings' sliders'), `reducedMotion()` and the chart's one-finger gesture (tap, hold to scrub, pan, or let the page scroll) |
| `ui/timeSpanPreference.ts` | The last picked Time span, remembered per device in browser storage (not in Backups) |
| `ui/homeSortPreference.ts` | The last picked Home sort order, remembered per device in browser storage (not in Backups) |
| `ui/weightStepPreference.ts` | The Weight step remembered per device in browser storage (not in Backups) |
| `ui/backupFile.ts` | `shareOrDownload(text, fileName)`: the share sheet where the browser can share files, else a download |
| `ui/lastBackup.ts` | When the user last exported a Backup, per device in browser storage (not in Backups) |

## Testing

- `domain/`: plain unit tests.
- `application/`: tests against the real Dexie store on `fake-indexeddb`. No mocks of the store. These test files are the one place `application/` may import an adapter, and lint allows it.
- `adapters/dexie/`: tests for schema upgrades, which need a raw old-version database.
- `adapters/ui/`: only `format.ts`'s pure helpers and `homeSortPreference.ts`'s fallbacks (unknown stored value, unavailable storage) are tested. Screens stay thin, so there's little logic in them to test.
