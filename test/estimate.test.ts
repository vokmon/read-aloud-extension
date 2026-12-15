import { describe, expect, test } from 'bun:test'
import { estimateSeconds, formatTime } from '../src/estimate'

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

test('formatTime', () => {
  expect(formatTime(0)).toBe('5 sec')
  expect(formatTime(42)).toBe('45 sec')
  expect(formatTime(60)).toBe('1 min')
  expect(formatTime(1519)).toBe('25 min')
  expect(formatTime(3900)).toBe('1 h 5 min')
})
