import { expect, test } from 'bun:test'
import { findSections } from '../src/pageText'

test('findSections lists each heading once, at its first sentence', () => {
  const fakeHeading = (tagName: string) => ({ tagName, getAttribute: () => null }) as unknown as Element
  const intro = fakeHeading('H1')
  const setup = fakeHeading('H3')
  const sentences = [
    { text: 'Before any heading.', heading: null },
    { text: 'What is this?', heading: intro },
    { text: 'A summary.', heading: intro },
    { text: 'Body text.', heading: null },
    { text: 'Set up', heading: setup },
  ]
  expect(findSections(sentences)).toEqual([
    { title: 'What is this? A summary.', level: 1, index: 1 },
    { title: 'Set up', level: 3, index: 4 },
  ])
})
