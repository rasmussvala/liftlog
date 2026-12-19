# liftlog

A personal tracker for one lifter's estimated one-rep max on a handful of main lifts.

## Language

**Exercise**:
A lift the user tracks, such as squat or bench press, identified by a name they choose. Names are unique, ignoring case. The user sets the order exercises appear in. Deleting an exercise deletes its entries too.
_Avoid_: Lift, movement

**Entry**:
The best set the user did for one exercise on one day, recorded as a weight in kg and a number of reps. There is at most one per exercise per day.
_Avoid_: Set, record, workout

**Exercise log**:
One exercise with all its entries, newest first. What the exercise screen shows.

**Estimated 1RM**:
The heaviest single rep the user could likely lift, worked out from an entry with the Epley formula. It is always derived from an entry, never entered directly.
_Avoid_: Max, PR, one-rep max (on its own)

**Target**:
The lightest weight, in the selected Weight step, that at a given number of reps would give an Estimated 1RM above the current one: the latest entry's, not the all-time best. The exercise screen shows one for every rep count from 1 to 12.
_Avoid_: Suggestion

**Weight step**:
The amount added or subtracted by the entry page's weight buttons and used to round Targets. It is chosen per device and defaults to 2.5 kg.

**Time span**:
The span of time the progress chart shows: M, 6M, Y or All. Each is a rolling window ending today, so 6M is always the last 6 months. All fits every entry.
_Avoid_: Range, period, zoom, filter

**Backup**:
A file holding all exercises, entries and Goals, which the user exports and can import to restore their data.
_Avoid_: Export, dump, snapshot

## Goals

**Goal**:
An Estimated 1RM the user aims to reach on one exercise by a goal date. An exercise has at most one. It starts on the day it was set, from the Estimated 1RM of the latest entry on or before that day.
_Avoid_: Target

**Plan**:
The path a Goal expects from its start to the goal date. It rises fastest at first and flattens, because strength gains slow over time.

**Range**:
The shaded area around the Plan, from half to one and a half times its planned gain: about how much lifters vary.
_Avoid_: Band, uncertainty band

**Trend**:
How fast the user's Estimated 1RM has been rising, in kg a month, fitted to their entries from the last 12 weeks. There is none when the entries are too few, too close together or not rising.

**Training level**:
Beginner, intermediate or advanced: the typical rate of gain for lifters at that stage. A Goal uses the user's Training level unless they choose to use their Trend instead.

**Forecast**:
Where the user would get at the rate of gain a Goal is based on: the Estimated 1RM reached by the goal date, or the date the goal weight would be reached.
_Avoid_: Estimate, projection, suggestion
