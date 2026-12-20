import { describe, expect, it } from 'vitest'
import { formatAxisWeight, rateLabel } from './format'

describe('rateLabel', () => {
  it('rounds the monthly gain to one decimal', () => {
    expect(rateLabel(0.75)).toBe('About +0.8 kg a month')
    expect(rateLabel(3)).toBe('About +3 kg a month')
  })

  it('never reads +0 for a light lift', () => {
    // A 3.17 kg pull-up at the intermediate pace.
    expect(rateLabel(0.024)).toBe('Less than 0.1 kg a month')
  })
})

describe('formatAxisWeight', () => {
  it('rounds to one decimal, as the Estimated 1RM above the chart does, and drops trailing zeros', () => {
    expect(formatAxisWeight(46.666667)).toBe('46.7')
    expect(formatAxisWeight(3.1666667)).toBe('3.2')
    expect(formatAxisWeight(102.5)).toBe('102.5')
    expect(formatAxisWeight(100)).toBe('100')
  })
})
