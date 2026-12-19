// The Time span the user last picked on the progress chart, remembered on this device for every Exercise.
// A viewer convenience, not logbook data, so it lives in browser storage and stays out of Backups.
import { TIME_SPANS, type TimeSpan } from '../../domain/progressChart'

// Keeps the key from when this was called Range, so a Time span picked before the rename still loads.
const KEY = `${__DATA_NAMESPACE__}.chartRange`

// Undefined when nothing is remembered or storage is unavailable.
export function rememberedTimeSpan(): TimeSpan | undefined {
  try {
    const stored = localStorage.getItem(KEY)
    return TIME_SPANS.find((timeSpan) => timeSpan === stored)
  } catch {
    return undefined
  }
}

export function rememberTimeSpan(timeSpan: TimeSpan) {
  try {
    localStorage.setItem(KEY, timeSpan)
  } catch {
    // Storage unavailable (private mode, blocked site data): the chart just won't remember.
  }
}
