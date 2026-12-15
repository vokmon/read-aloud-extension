import { describe, expect, test } from 'bun:test'
import { estimateSeconds, formatClock } from '../src/estimate'

describe('estimateSeconds', () => {
  const nothingRead = { chars: 0, seconds: 0 }

  test('uses a typical pace before anything is read', () => {
    expect(estimateSeconds({ chars: 1400, rate: 1, measured: nothingRead })).toBeCloseTo(100)
    expect(estimateSeconds({ chars: 1400, rate: 2, measured: nothingRead })).toBeCloseTo(50)
  })

  test('moves towards the measured pace as more is read', () => {
    const measured = { chars: 100_000, seconds: 10_000 } // 10 characters a second
    expect(estimateSeconds({ chars: 1000, rate: 1, measured })).toBeCloseTo(100, 0)
  })
})

test('formatClock', () => {
  expect(formatClock(0)).toBe('0:00')
  expect(formatClock(65.4)).toBe('1:05')
  expect(formatClock(59.7)).toBe('1:00')
  expect(formatClock(3750)).toBe('1:02:30')
})
