import type { Sentence } from './pageText'

/** Milliseconds of silence at normal speed. */
const PAUSE = {
  sentence: 150,
  listItem: 350, // also table cells
  paragraph: 650,
  afterHeading: 700,
  beforeHeading: 1100,
}

type Spoken = Pick<Sentence, 'parts' | 'heading' | 'isItem'>

/** How long to wait between two sentences, the way a person reading aloud would. */
export function pauseBetween({
  current,
  next,
  rate,
}: {
  current: Spoken
  next: Spoken | undefined
  rate: number
}): number {
  if (!next) return 0
  return PAUSE[breakBetween(current, next)] / rate
}

function breakBetween(current: Spoken, next: Spoken): keyof typeof PAUSE {
  // Sentences from the same block of text share their parts.
  if (current.parts === next.parts) return 'sentence'
  if (next.heading && next.heading !== current.heading) return 'beforeHeading'
  if (current.heading) return 'afterHeading'
  return current.isItem && next.isItem ? 'listItem' : 'paragraph'
}
