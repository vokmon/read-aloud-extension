import { expect, test } from 'bun:test'
import { neighbourSections, sectionMarks, sentenceIndexAt, sentenceStarts } from '../src/timeline'

const { starts, totalChars } = sentenceStarts(Array.from({ length: 100 }, () => ({ text: 'ten chars.' })))

test('sentenceStarts and sentenceIndexAt agree', () => {
  expect(totalChars).toBe(1000)
  expect(sentenceIndexAt({ starts, chars: 0 })).toBe(0)
  expect(sentenceIndexAt({ starts, chars: 19 })).toBe(1)
  expect(sentenceIndexAt({ starts, chars: 1000 })).toBe(99)
})

test('sectionMarks skips the very start and marks every heading on a small page', () => {
  const sections = [
    { title: 'Title', level: 1, index: 0 },
    { title: 'Part', level: 2, index: 25 },
    { title: 'Detail', level: 3, index: 50 },
  ]
  expect(sectionMarks({ sections, starts, totalChars })).toEqual([
    { index: 25, at: 0.25 },
    { index: 50, at: 0.5 },
  ])
})

test('sectionMarks keeps only the main headings when there are many', () => {
  const sections = Array.from({ length: 50 }, (_, i) => ({ title: `${i}`, level: i % 10 ? 3 : 2, index: i * 2 }))
  expect(sectionMarks({ sections, starts, totalChars }).map(({ index }) => index)).toEqual([20, 40, 60, 80])
})

test('sectionMarks handles a page with no text', () => {
  expect(sectionMarks({ sections: [], starts: [], totalChars: 0 })).toEqual([])
})

test('neighbourSections', () => {
  const sections = [5, 20].map((index) => ({ title: `${index}`, level: 2, index }))
  expect(neighbourSections({ sections, index: 0 })).toEqual({ previous: undefined, next: 5 })
  expect(neighbourSections({ sections, index: 5 })).toEqual({ previous: 0, next: 20 })
  expect(neighbourSections({ sections, index: 12 })).toEqual({ previous: 5, next: 20 })
  expect(neighbourSections({ sections, index: 20 })).toEqual({ previous: 5, next: undefined })
  expect(neighbourSections({ sections: [], index: 3 })).toEqual({ previous: undefined, next: undefined })
})
