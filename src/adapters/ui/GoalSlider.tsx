import type { ReactNode } from 'react'

// One of goal settings' sliders: a heading with the value, the slider, and its two ends under it. A ▼ marker can
// sit above the track at the Forecast; tapping it moves the slider there.
export function GoalSlider({
  id,
  label,
  valueLabel,
  range,
  value,
  valueText,
  onChange,
  marker,
}: {
  id: string
  label: string
  valueLabel: ReactNode
  range: { min: number; max: number; step: number; minLabel: string; maxLabel: string }
  value: number
  valueText?: string
  onChange: (value: number) => void
  // Where the Forecast puts this slider, and the marker's accessible name.
  marker?: { value: number; label: string }
}) {
  const { min, max, step, minLabel, maxLabel } = range
  const share = marker && max > min ? Math.min(1, Math.max(0, (marker.value - min) / (max - min))) : 0
  return (
    <>
      <label htmlFor={id} className="mt-6 flex items-center justify-between text-headline">
        <span>{label}</span>
        <span className="tabular-nums">{valueLabel}</span>
      </label>
      <div className="goal-range-wrap mt-3">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-valuetext={valueText}
          onChange={(event) => onChange(Number(event.target.value))}
          className="goal-range w-full"
        />
        {marker && (
          <button
            type="button"
            aria-label={marker.label}
            onClick={() => onChange(marker.value)}
            // The thumb's centre runs from half a thumb in at each end, so the marker follows the same track.
            style={{ left: `calc(var(--goal-thumb) / 2 + (100% - var(--goal-thumb)) * ${share})` }}
            className="goal-range-marker"
          >
            ▼
          </button>
        )}
      </div>
      <div className="flex justify-between text-footnote text-label-secondary tabular-nums">
        <span>{minLabel}</span>
        <span>{maxLabel}</span>
      </div>
    </>
  )
}
