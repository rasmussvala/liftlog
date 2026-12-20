import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { rememberedHomeSortOrder, rememberHomeSortOrder } from './homeSortPreference'

// Browser storage is the boundary here, so the tests stand in a Map-backed one.
function fakeStorage() {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  }
}

describe('home sort preference', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', fakeStorage())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('recalls the sort order last picked', () => {
    rememberHomeSortOrder('workout-desc')
    expect(rememberedHomeSortOrder()).toBe('workout-desc')
  })

  it('recalls nothing when the stored value is not a sort order', () => {
    // Say, one a later version wrote and then dropped.
    vi.stubGlobal('localStorage', { getItem: () => 'alphabetical', setItem: () => {} })
    expect(rememberedHomeSortOrder()).toBeUndefined()
  })

  it('carries on without remembering when storage is unavailable', () => {
    const blocked = () => {
      throw new DOMException('Storage blocked', 'SecurityError')
    }
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
    expect(() => rememberHomeSortOrder('workout-asc')).not.toThrow()
    expect(rememberedHomeSortOrder()).toBeUndefined()
  })
})
