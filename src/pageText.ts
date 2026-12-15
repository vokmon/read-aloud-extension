interface TextPart {
  node: Text
  from: number
  at: number
  length: number
}

interface Block {
  element: Element
  text: string
  parts: TextPart[]
}

export interface Sentence {
  text: string
  /** Where the sentence starts within its block's text. */
  at: number
  parts: TextPart[]
  /** The heading this sentence belongs to, when it is part of one. */
  heading: Element | null
  /** Part of a list or table. */
  isItem: boolean
}

export interface Section {
  title: string
  /** 1 for the biggest heading, 6 for the smallest. */
  level: number
  /** Index of the section's first sentence. */
  index: number
}

const SKIP = [
  '[data-read-aloud]', // our own player
  'script,style,noscript,template,svg,canvas,video,audio,iframe,pre',
  'nav,aside,footer,button,select,input,textarea,[aria-hidden="true"]',
  '[role="navigation"],[role="button"],[role="toolbar"],[role="menu"]',
].join(',')

function findRoot(): HTMLElement {
  const hasText = (element: HTMLElement) => element.innerText.trim().length > 200
  const main = document.querySelector<HTMLElement>('main, [role="main"]')
  if (main && hasText(main)) return main
  const [article, ...others] = document.querySelectorAll<HTMLElement>('article')
  if (article && !others.length && hasText(article)) return article
  return document.body
}

function shouldSkip(element: Element): boolean {
  if (element.matches(SKIP)) return true
  const style = getComputedStyle(element)
  if (style.display === 'none') return true
  // Text meant only for screen readers is usually a 1px absolute box.
  return (
    element instanceof HTMLElement &&
    style.position === 'absolute' &&
    style.overflow === 'hidden' &&
    element.offsetWidth <= 1 &&
    element.offsetHeight <= 1
  )
}

function blockOf(parent: Element): Element {
  let element = parent
  while (element.parentElement && /^(inline|contents)/.test(getComputedStyle(element).display)) {
    element = element.parentElement
  }
  return element
}

/** Splits the page, or just the given range, into readable sentences. */
export function collectSentences(range: Range | null = null): Sentence[] {
  const root = range ? range.commonAncestorContainer : findRoot()
  const start = root instanceof Text ? root.parentElement! : root
  const walker = document.createTreeWalker(start, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (node) =>
    node instanceof Element && shouldSkip(node) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  )
  const blocks: Block[] = []
  let current: Block | undefined
  while (walker.nextNode()) {
    const node = walker.currentNode
    if (!(node instanceof Text)) {
      if (node.nodeName === 'BR') current = undefined
      continue
    }
    const parent = node.parentElement
    if (!parent || !node.data || (range && !range.intersectsNode(node))) continue
    if (getComputedStyle(parent).visibility !== 'visible') continue
    const from = range && node === range.startContainer ? range.startOffset : 0
    const to = range && node === range.endContainer ? range.endOffset : node.length
    if (from >= to) continue
    const element = blockOf(parent)
    if (!current || current.element !== element) {
      current = { element, text: '', parts: [] }
      blocks.push(current)
    }
    current.parts.push({ node, from, at: current.text.length, length: to - from })
    current.text += node.data.slice(from, to)
  }

  const segmenter = new Intl.Segmenter(document.documentElement.lang || undefined, { granularity: 'sentence' })
  return blocks.flatMap(({ element, text, parts }) => {
    const heading = element.closest('h1,h2,h3,h4,h5,h6,[role="heading"]')
    const isItem = element.closest('li,dt,dd,td,th') !== null
    // Swapping whitespace one-for-one keeps offsets lined up with the page.
    return [...segmenter.segment(text.replace(/\s/g, ' '))]
      .map(({ segment, index }) => ({
        text: segment.trim(),
        at: index + segment.length - segment.trimStart().length,
        parts,
        heading,
        isItem,
      }))
      .filter((sentence) => /[\p{L}\p{N}]/u.test(sentence.text))
  })
}

function headingLevel(heading: Element): number {
  return Number(heading.getAttribute('aria-level') ?? /^H([1-6])$/.exec(heading.tagName)?.[1] ?? 2)
}

/** One section per heading, for the marks and previews on the progress bar. */
export function findSections(sentences: Pick<Sentence, 'text' | 'heading'>[]): Section[] {
  const sections: Section[] = []
  let previous: Element | null = null
  sentences.forEach(({ text, heading }, index) => {
    const last = sections.at(-1)
    if (heading && heading === previous && last) last.title += ` ${text}`
    else if (heading) sections.push({ title: text, level: headingLevel(heading), index })
    previous = heading
  })
  return sections
}

/** Index of the sentence at a point in the window, or -1. */
export function sentenceAt({ sentences, x, y }: { sentences: Sentence[]; x: number; y: number }): number {
  const caret = document.caretRangeFromPoint(x, y)
  if (!caret) return -1
  return sentences.findIndex(
    (sentence) =>
      sentence.parts.some(({ node }) => node === caret.startContainer) &&
      rangeFor({ sentence })?.isPointInRange(caret.startContainer, caret.startOffset),
  )
}

export function isOnPage(sentence: Sentence): boolean {
  return sentence.parts.every(({ node }) => node.isConnected)
}

/** The page range for part of a sentence, or null if the page has changed since it was collected. */
export function rangeFor({
  sentence,
  from = 0,
  to = sentence.text.length,
}: {
  sentence: Sentence
  from?: number
  to?: number
}) {
  const startAt = sentence.at + from
  const endAt = sentence.at + to
  const start = sentence.parts.find((part) => startAt < part.at + part.length)
  const end = sentence.parts.find((part) => endAt <= part.at + part.length)
  if (!start?.node.isConnected || !end?.node.isConnected) return null
  try {
    const range = document.createRange()
    range.setStart(start.node, start.from + startAt - start.at)
    range.setEnd(end.node, end.from + endAt - end.at)
    return range
  } catch {
    return null // the page edited this text after it was collected
  }
}
