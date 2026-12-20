// The sort order the user last picked on Home, remembered on this device.
// A viewer convenience, not logbook data, so it lives in browser storage and stays out of Backups.
export const HOME_SORT_ORDERS = ['manual', 'workout-asc', 'workout-desc'] as const
export type HomeSortOrder = (typeof HOME_SORT_ORDERS)[number]

const KEY = `${__DATA_NAMESPACE__}.homeSortOrder`

// Undefined when nothing is remembered or storage is unavailable.
export function rememberedHomeSortOrder(): HomeSortOrder | undefined {
  try {
    const stored = localStorage.getItem(KEY)
    return HOME_SORT_ORDERS.find((order) => order === stored)
  } catch {
    return undefined
  }
}

export function rememberHomeSortOrder(order: HomeSortOrder) {
  try {
    localStorage.setItem(KEY, order)
  } catch {
    // Storage unavailable (private mode, blocked site data): Home just won't remember.
  }
}
