import { expect, test } from 'bun:test'
import { findSections } from '../src/pageText'

test('findSections lists each heading once, at its first sentence', () => {
  const intro = {} as Element
  const setup = {} as Element
  const sentences = [
    { text: 'Before any heading.', heading: null },
    { text: 'What is this?', heading: intro },
    { text: 'A summary.', heading: intro },
    { text: 'Body text.', heading: null },
    { text: 'Set up', heading: setup },
  ]
  expect(findSections(sentences)).toEqual([
    { title: 'What is this? A summary.', index: 1 },
    { title: 'Set up', index: 4 },
  ])
})
