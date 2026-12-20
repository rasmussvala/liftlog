import { Triangle } from 'lucide-react'
import type { ReactNode } from 'react'

// One of goal settings' sliders: a heading with the value, the slider, its two ends under it and an optional note.
// A marker (Lucide's Triangle, filled and pointing down: a ▼) can sit above the track at the Forecast; tapping it
// moves the slider there.
export function GoalSlider({
  id,
  label,
  valueLabel,
  bounds,
  value,
  valueText,
  onChange,
  marker,
  note,
}: {
  id: string
  label: string
  valueLabel: ReactNode
  // The slider's ends and step, and the labels under its ends.
  bounds: { min: number; max: number; step: number; minLabel: string; maxLabel: string }
  value: number
  valueText?: string
  onChange: (value: number) => void
  // Where the Forecast puts this slider, and the marker's accessible name.
  marker?: { value: number; label: string }
  // A line under the ends, such as why the thumb and the value disagree.
  note?: string
}) {
  const { min, max, step, minLabel, maxLabel } = bounds
  const share = marker && max > min ? Math.min(1, Math.max(0, (marker.value - min) / (max - min))) : 0
  return (
    <>
      <label htmlFor={id} className="mt-6 flex items-center justify-between text-headline">
        <span>{label}</span>
        <span className="tabular-nums">{valueLabel}</span>
      </label>
      <div className="goal-slider-wrap mt-3">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-valuetext={valueText}
          onChange={(event) => onChange(Number(event.target.value))}
          className="goal-slider w-full"
        />
        {marker && (
          <button
            type="button"
            aria-label={marker.label}
            onClick={() => onChange(marker.value)}
            // The thumb's centre runs from half a thumb in at each end, so the marker follows the same track.
            style={{ left: `calc(var(--goal-thumb) / 2 + (100% - var(--goal-thumb)) * ${share})` }}
            className="goal-slider-marker"
          >
            <Triangle aria-hidden size={24} strokeWidth={1.75} fill="currentColor" className="rotate-180" />
          </button>
        )}
      </div>
      <div className="flex justify-between text-footnote text-label-secondary tabular-nums">
        <span>{minLabel}</span>
        <span>{maxLabel}</span>
      </div>
      {note && <p className="mt-1 text-footnote text-label-secondary">{note}</p>}
    </>
  )
}
