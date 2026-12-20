// How a goal settings slider's ▼ marker moves: along the track as the Forecast moves, off or back in at the end when
// the Forecast passes it, and fading where it is when it goes or comes back for any other reason.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { reducedMotion, useSpring } from './chartMotion'

// How quickly a slider's end and its marker spring to a new place, in seconds: settled in about 300ms, quicker than
// the progress chart's rescale, as they move on every step of a drag.
export const SLIDER_RESPONSE = 0.25
// How long a marker takes to fade out off the end, or in from it: as long as it's seen sliding.
const OFF_END_FADE_MS = 250
// How long a marker takes to fade where it is, as when the thumb lands on it: quick, as dragging can cross it often.
const IN_PLACE_FADE_MS = 150

export interface ForecastMarkerMotion {
  // Where the marker is drawn, in the slider's units.
  at: number
  // The marker has gone but is still fading out, off the end or where it is: drawn, but not tappable.
  leaving: boolean
  // How long its opacity takes to change, out or in.
  fadeMs: number
}

// `target` is where the Forecast puts the marker, or undefined with no marker; `pastEnd` says the Forecast is past
// the slider's end (`max`). A marker already showing springs to its new place. One that appears fades in where it is,
// or springs in from the end while fading in when the Forecast was past it. One that goes because the Forecast passes
// the end springs off it while fading out; any other (the goal now matches, say) fades out where it is. Under reduced
// motion it never moves, only fades.
export function useForecastMarker(target: number | undefined, pastEnd: boolean, min: number, max: number): ForecastMarkerMotion {
  const spring = useSpring(target ?? min, SLIDER_RESPONSE)
  // Set as the render that loses the marker happens, so it never leaves the page and its opacity transitions.
  const [leaving, setLeaving] = useState<'off-end' | 'in-place' | undefined>()
  const [fromEnd, setFromEnd] = useState(false)
  const [previous, setPrevious] = useState({ target, pastEnd })
  if (target !== previous.target || pastEnd !== previous.pastEnd) {
    setPrevious({ target, pastEnd })
    if (target !== undefined) {
      setLeaving(undefined)
      if (previous.target === undefined) setFromEnd(previous.pastEnd)
    } else if (previous.target !== undefined) setLeaving(pastEnd ? 'off-end' : 'in-place')
  }
  const fadeMs = leaving === 'off-end' || (!leaving && fromEnd) ? OFF_END_FADE_MS : IN_PLACE_FADE_MS
  // On screen, whether showing or leaving: one coming back then springs from where it is.
  const onScreen = useRef(target !== undefined)
  const { to, jump } = spring
  // Before it's painted, so a marker never shows a frame in the wrong place.
  useLayoutEffect(() => {
    if (target === undefined) {
      if (onScreen.current && pastEnd && !reducedMotion()) to(max)
    } else {
      if (onScreen.current) to(target)
      else if (fromEnd) {
        jump(max)
        to(target)
      } else jump(target)
      onScreen.current = true
    }
    // `max` is read, not followed: only the marker and the Forecast's side of the end move it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, pastEnd, fromEnd, to, jump])
  useEffect(() => {
    if (!leaving) return
    const timeout = setTimeout(
      () => {
        onScreen.current = false
        setLeaving(undefined)
      },
      leaving === 'off-end' ? OFF_END_FADE_MS : IN_PLACE_FADE_MS,
    )
    return () => clearTimeout(timeout)
  }, [leaving])
  return { at: spring.value, leaving: leaving !== undefined, fadeMs }
}
