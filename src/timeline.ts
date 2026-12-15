import type { Section } from './pageText'

const MAX_MARKS = 12
const MIN_MARK_GAP = 0.015 // share of the bar, so neighbouring marks never touch

/** Where each sentence starts, counted in characters. Characters stand in for reading time. */
export function sentenceStarts(sentences: { text: string }[]): { starts: number[]; totalChars: number } {
  let totalChars = 0
  const starts = sentences.map(({ text }) => {
    const start = totalChars
    totalChars += text.length
    return start
  })
  return { starts, totalChars }
}

export function sentenceIndexAt({ starts, chars }: { starts: number[]; chars: number }): number {
  return Math.max(
    0,
    starts.findLastIndex((start) => start <= chars),
  )
}

export interface Mark {
  index: number
  /** Position along the bar, from 0 to 1. */
  at: number
}

/** Marks for the bar. On pages with many headings, only the main levels are kept. */
export function sectionMarks({
  sections,
  starts,
  totalChars,
}: {
  sections: Section[]
  starts: number[]
  totalChars: number
}): Mark[] {
  const levels = [...new Set(sections.map(({ level }) => level))].sort((a, b) => a - b)
  const upTo = (max: number) => sections.filter(({ level }) => level <= max)
  const deepest = levels.findLast((level) => upTo(level).length <= MAX_MARKS) ?? levels[0] ?? 0
  const marks: Mark[] = []
  for (const { index } of upTo(deepest)) {
    const at = (starts[index] ?? 0) / totalChars
    if (at - (marks.at(-1)?.at ?? 0) >= MIN_MARK_GAP) marks.push({ index, at })
  }
  return marks
}

/**
 * The sentences that the section buttons move to, or undefined when there is nowhere to go.
 * "Previous" is the start of the current section, or the section before when already there.
 */
export function neighbourSections({ sections, index }: { sections: Section[]; index: number }) {
  const start = sections.length && index > 0 ? 0 : undefined // text above the first heading
  return {
    previous: sections.findLast((section) => section.index < index)?.index ?? start,
    next: sections.find((section) => section.index > index)?.index,
  }
}
