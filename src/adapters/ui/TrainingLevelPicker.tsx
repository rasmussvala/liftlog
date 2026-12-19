import { RotateCcw } from 'lucide-react'
import type { Forecast } from '../../domain/forecast'
import { TRAINING_LEVELS, type TrainingLevel } from '../../domain/goal'
import { formatWeight } from './format'
import { press } from './press'

const LABELS: Record<TrainingLevel, string> = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' }

// Goal settings' rate picker: the Training level chips, and below them the switch to use the Trend instead (only
// when there is one). The level stays picked under the switch, so turning it off brings it back. Reset appears once
// the picker differs from the default.
export function TrainingLevelPicker({
  trainingLevel,
  forecast,
  onLevel,
  onUseTrend,
  onReset,
}: {
  trainingLevel: TrainingLevel
  forecast: Forecast
  onLevel: (level: TrainingLevel) => void
  onUseTrend: (useTrend: boolean) => void
  onReset: () => void
}) {
  const { trend, usingTrend, kgPerMonth, isDefaultRate } = forecast
  const resetLabel = `Reset to ${trend === undefined ? 'intermediate' : 'my trend'}`
  return (
    <>
      <div className="mt-6 flex items-center justify-between">
        <h3 className={`text-headline ${usingTrend ? 'text-label-secondary' : ''}`}>Training level</h3>
        {isDefaultRate ? (
          <span aria-hidden className="size-11" />
        ) : (
          <button
            type="button"
            onClick={onReset}
            aria-label={resetLabel}
            title={resetLabel}
            className="flex size-11 shrink-0 items-center justify-center rounded-full text-tint active:bg-surface-raised motion-safe:animate-reset-appear motion-reduce:animate-fade-in"
          >
            <RotateCcw size={24} strokeWidth={1.75} aria-hidden />
          </button>
        )}
      </div>
      <div role="group" aria-label="Training level" className={`mt-2 flex flex-wrap gap-2 ${usingTrend ? 'opacity-40' : ''}`}>
        {TRAINING_LEVELS.map((level) => {
          const selected = !usingTrend && trainingLevel === level
          return (
            <button
              key={level}
              type="button"
              disabled={usingTrend}
              aria-pressed={selected}
              onClick={() => onLevel(level)}
              className={`min-h-11 rounded-full border px-3 text-subhead ${selected ? 'border-tint bg-tint/15 text-tint' : 'border-separator text-label-secondary'} ${press}`}
            >
              {LABELS[level]}
            </button>
          )
        })}
      </div>
      {trend !== undefined && (
        <label className="mt-4 flex min-h-11 items-center justify-between gap-4">
          <span>
            <span className="block text-headline">Use my trend instead</span>
            <span className="block text-footnote text-label-secondary">Based on your last 12 weeks</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={usingTrend}
            onChange={(event) => onUseTrend(event.target.checked)}
            className="trend-switch"
          />
        </label>
      )}
      {kgPerMonth > 0 && (
        <p className="mt-2 text-footnote text-label-secondary">
          About +{formatWeight(Math.round(kgPerMonth * 10) / 10)} kg a month now, slowing over time.
        </p>
      )}
    </>
  )
}
