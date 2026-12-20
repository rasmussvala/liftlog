// How a goal settings slider's ▼ marker moves: along the track as the Forecast moves, and off or back in at the end
// when the Forecast passes it.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { reducedMotion, useSpring } from './chartMotion'

// How quickly a slider's end and its marker spring to a new place, in seconds: settled in about 300ms, quicker than
// the progress chart's rescale, as they move on every step of a drag.
export const SLIDER_RESPONSE = 0.25
// How long a marker takes to fade out off the end, or in from it.
export const MARKER_FADE_MS = 250

export interface ForecastMarkerMotion {
  // Where the marker is drawn, in the slider's units.
  at: number
  // The Forecast passed the end, so the marker is sliding off it and fading out: drawn, but not tappable.
  leaving: boolean
  // The marker came back from past the end, so it fades in as it springs in.
  fromEnd: boolean
}

// `target` is where the Forecast puts the marker, or undefined with no marker; `pastEnd` says the Forecast is past
// the slider's end (`max`). A marker already showing springs to its new place. One that appears starts in place, or
// springs in from the end when the Forecast was past it. One that goes because the Forecast passes the end springs off
// it while fading out; any other just goes. Under reduced motion it jumps, and a leaving one fades where it is.
export function useForecastMarker(target: number | undefined, pastEnd: boolean, min: number, max: number): ForecastMarkerMotion {
  const spring = useSpring(target ?? min, SLIDER_RESPONSE)
  // Set as the render that loses the marker happens, so it never leaves the page and its opacity transitions.
  const [leaving, setLeaving] = useState(false)
  const [fromEnd, setFromEnd] = useState(false)
  const [previous, setPrevious] = useState({ target, pastEnd })
  if (target !== previous.target || pastEnd !== previous.pastEnd) {
    setPrevious({ target, pastEnd })
    if (target !== undefined) {
      setLeaving(false)
      if (previous.target === undefined) setFromEnd(previous.pastEnd)
    } else if (previous.target !== undefined && pastEnd) setLeaving(true)
  }
  // On screen, whether showing or leaving: one coming back then springs from where it is.
  const onScreen = useRef(target !== undefined)
  const { to, jump } = spring
  // Before it's painted, so a marker never shows a frame in the wrong place.
  useLayoutEffect(() => {
    if (target === undefined) {
      if (onScreen.current && pastEnd) {
        if (!reducedMotion()) to(max)
      } else onScreen.current = false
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
    const timeout = setTimeout(() => {
      onScreen.current = false
      setLeaving(false)
    }, MARKER_FADE_MS)
    return () => clearTimeout(timeout)
  }, [leaving])
  return { at: spring.value, leaving, fromEnd }
}
