import { rangeFor, type Sentence } from './pageText'

// These names match public/highlight.css.
const SENTENCE = 'read-aloud-sentence'
const WORD = 'read-aloud-word'
const PICK = 'read-aloud-pick'

/** Uses the CSS Custom Highlight API, so the page's own HTML is never modified. */
export class Highlighter {
  private sentence = new Highlight()
  private word = new Highlight()
  private pick = new Highlight()

  constructor() {
    this.word.priority = 1
    this.pick.priority = 2
    CSS.highlights.set(SENTENCE, this.sentence)
    CSS.highlights.set(WORD, this.word)
    CSS.highlights.set(PICK, this.pick)
  }

  showSentence(sentence: Sentence) {
    this.clear()
    const range = rangeFor({ sentence })
    if (!range) return
    this.sentence.add(range)
    const box = range.getBoundingClientRect()
    if (box.top < 80 || box.bottom > innerHeight - 120) {
      range.startContainer.parentElement?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
  }

  showWord({ sentence, from, length }: { sentence: Sentence; from: number; length: number }) {
    // Some voices do not report how long the word is.
    const size = length || sentence.text.slice(from).search(/\s|$/)
    const range = rangeFor({ sentence, from, to: Math.min(from + size, sentence.text.length) })
    this.word.clear()
    if (range) this.word.add(range)
  }

  /** Marks the sentence under the mouse while choosing where to start. */
  showPick(sentence: Sentence | undefined) {
    const range = sentence && rangeFor({ sentence })
    this.pick.clear()
    if (range) this.pick.add(range)
  }

  clear() {
    this.sentence.clear()
    this.word.clear()
  }

  destroy() {
    CSS.highlights.delete(SENTENCE)
    CSS.highlights.delete(WORD)
    CSS.highlights.delete(PICK)
  }
}
