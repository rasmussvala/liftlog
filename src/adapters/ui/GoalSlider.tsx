import { Triangle } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { useSpring } from './chartMotion'
import { MARKER_FADE_MS, SLIDER_RESPONSE, useForecastMarker } from './forecastMarkerMotion'

// One of goal settings' sliders: a heading with the value, the slider, its two ends under it and an optional note.
// A marker (Lucide's Triangle, filled and pointing down: a ▼) can sit above the track at the Forecast; tapping it
// moves the slider there. When the slider's end grows the thumb and marker spring to their new places; the marker
// itself moves as useForecastMarker says.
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
  // Where the Forecast puts this slider, and the marker's accessible name; or past-end, when the Forecast is past the
  // slider's end, so a marker leaves off the end and one coming back arrives from it.
  marker?: { value: number; label: string } | 'past-end'
  // A line under the ends, such as why the thumb and the value disagree.
  note?: string
}) {
  const { min, max, step, minLabel, maxLabel } = bounds
  const shown = typeof marker === 'object' ? marker : undefined
  const endSpring = useSpring(max, SLIDER_RESPONSE)
  const { to: endTo } = endSpring
  useEffect(() => endTo(max), [max, endTo])
  const markerMotion = useForecastMarker(shown?.value, marker === 'past-end', min, max)
  // The track's end as drawn: never short of the thumb's value, so the browser can't clamp it while the end grows.
  const trackMax = Math.max(endSpring.value, value)
  const share = trackMax > min ? Math.min(1, Math.max(0, (markerMotion.at - min) / (trackMax - min))) : 0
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
          max={trackMax}
          step={step}
          value={value}
          aria-valuetext={valueText}
          onChange={(event) => onChange(Number(event.target.value))}
          className="goal-slider w-full"
        />
        {(shown || markerMotion.leaving) && (
          <button
            type="button"
            aria-label={shown?.label}
            // A leaving marker is only a picture of where the Forecast went: it can't be tapped or reached.
            aria-hidden={!shown || undefined}
            tabIndex={shown ? undefined : -1}
            onClick={() => shown && onChange(shown.value)}
            style={{
              // The thumb's centre runs from half a thumb in at each end, so the marker follows the same track. Moved
              // with a transform, a share of the track's width (100cqw), so springing it never lays out the page.
              transform: `translate(calc(-50% + (100cqw - var(--goal-thumb)) * ${share}), -50%)`,
              // Plain ease-out, not a stronger curve: the marker must stay visible long enough to be seen sliding.
              transition: `opacity ${MARKER_FADE_MS}ms ease-out`,
            }}
            className={[
              'goal-slider-marker',
              shown ? '' : 'goal-slider-marker-leaving',
              markerMotion.fromEnd ? 'goal-slider-marker-from-end' : '',
            ]
              .filter(Boolean)
              .join(' ')}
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
