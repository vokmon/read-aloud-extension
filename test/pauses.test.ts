import { expect, test } from 'bun:test'
import { pauseBetween } from '../src/pauses'

const block = ({ heading = false, isItem = false } = {}) => ({
  parts: [],
  heading: heading ? ({} as Element) : null,
  isItem,
})
const pause = (current: ReturnType<typeof block>, next?: ReturnType<typeof block>, rate = 1) =>
  pauseBetween({ current, next, rate })

test('pauses grow with the size of the break', () => {
  const text = block()
  const sentence = pause(text, text)
  const item = pause(block({ isItem: true }), block({ isItem: true }))
  const paragraph = pause(text, block())
  const section = pause(text, block({ heading: true }))
  expect(sentence).toBeGreaterThan(0)
  expect(item).toBeGreaterThan(sentence)
  expect(paragraph).toBeGreaterThan(item)
  expect(section).toBeGreaterThan(paragraph)
})

test('pauses shrink at faster speeds, and there is none at the end', () => {
  expect(pause(block(), block(), 2)).toBe(pause(block(), block()) / 2)
  expect(pause(block())).toBe(0)
})
