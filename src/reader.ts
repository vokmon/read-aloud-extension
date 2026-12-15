import { estimateSeconds, type Pace } from './estimate'
import { Highlighter } from './highlighter'
import { sectionMarks, sentenceStarts, type Mark } from './timeline'
import { collectSentences, findSections, isOnPage, sentenceAt, type Section, type Sentence } from './pageText'

export interface ReaderSnapshot {
  state: 'stopped' | 'playing' | 'paused'
  index: number
  sections: Section[]
  marks: Mark[]
  starts: number[]
  totalChars: number
  /** Characters read so far. */
  position: number
  secondsPerChar: number
  rate: string
  voice: string
  voices: SpeechSynthesisVoice[]
  /** Waiting for a click on the sentence to start from. */
  picking: boolean
  error: string | null
}

interface Settings {
  rate?: string
  voice?: string
}

const NO_PACE: Pace = { chars: 0, seconds: 0 }
const synth = window.speechSynthesis
const PRESS_EVENTS = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'] as const
const isInPlayer = ({ target }: Event) => target instanceof Element && target.matches('[data-read-aloud]')
const pageUrl = () => location.href.split('#')[0]

/** Owns playback. React reads it through subscribe() and getSnapshot(). */
export class Reader {
  private highlighter = new Highlighter()
  private listeners = new Set<() => void>()
  private sentences: Sentence[] = []
  private offset = 0 // character within the current sentence, so pause resumes at the same word
  private run = 0 // events from an older run are ignored
  private utterance: SpeechSynthesisUtterance | null = null // Chrome can garbage-collect it mid-speech otherwise
  private readingSelection = false
  private pickable: Sentence[] = []
  private measured = NO_PACE // real reading pace for the current voice and speed
  private url = pageUrl()
  private urlTimer: ReturnType<typeof setInterval>
  private estimateTimer: ReturnType<typeof setTimeout> | undefined
  private snapshot: ReaderSnapshot = {
    state: 'stopped',
    index: 0,
    sections: [],
    marks: [],
    starts: [],
    totalChars: 0,
    position: 0,
    secondsPerChar: 0,
    rate: '1',
    voice: '',
    voices: [],
    picking: false,
    error: null,
  }

  constructor() {
    document.addEventListener('click', this.onPageClick, true)
    window.addEventListener('pagehide', this.silence)
    synth.addEventListener('voiceschanged', this.loadVoices)
    this.urlTimer = setInterval(this.checkUrl, 500)
  }

  async init() {
    const saved = await chrome.storage.local.get<Settings>(['rate', 'voice'])
    this.update({ rate: saved.rate ?? '1', voice: saved.voice ?? '' })
    this.loadVoices()
    this.estimatePage()
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  getSnapshot = () => this.snapshot

  toggle = () => {
    if (this.snapshot.state === 'playing') this.pause()
    else if (this.snapshot.state === 'paused') this.speak()
    else this.restart()
  }

  stop = () => {
    this.silence()
    this.estimatePage()
  }

  restart = () => {
    this.silence()
    const selection = getSelection()
    const range = selection?.rangeCount && selection.toString().trim() ? selection.getRangeAt(0).cloneRange() : null
    this.readingSelection = range !== null
    this.setSentences(collectSentences(range))
    if (this.sentences.length) this.speak()
  }

  /** Moves to a sentence. If nothing was playing, waits there for Play. */
  jump = (to: number) => {
    const index = Math.max(0, Math.min(to, this.sentences.length - 1))
    const sentence = this.sentences[index]
    if (!sentence) return
    this.offset = 0
    if (this.snapshot.state === 'playing') {
      this.update({ index })
      return this.speak()
    }
    this.update({ index, state: 'paused' })
    this.refreshIfStale()
    this.highlighter.showSentence(this.sentences[this.snapshot.index] ?? sentence)
  }

  sentenceText = (index: number) => this.sentences[index]?.text ?? ''
  togglePicking = () => this.setPicking(!this.snapshot.picking)
  previous = () => this.jump(this.snapshot.index - 1)
  next = () => this.jump(this.snapshot.index + 1)
  setRate = (rate: string) => this.changeSettings({ rate })
  setVoice = (voice: string) => this.changeSettings({ voice })

  destroy() {
    this.setPicking(false)
    this.silence()
    clearInterval(this.urlTimer)
    clearTimeout(this.estimateTimer)
    document.removeEventListener('click', this.onPageClick, true)
    window.removeEventListener('pagehide', this.silence)
    synth.removeEventListener('voiceschanged', this.loadVoices)
    this.highlighter.destroy()
  }

  private setSentences(sentences: Sentence[], index = 0) {
    this.sentences = sentences
    const { starts, totalChars } = sentenceStarts(sentences)
    const sections = findSections(sentences)
    const marks = sectionMarks({ sections, starts, totalChars })
    this.update({ index, sections, marks, starts, totalChars })
  }

  private update(change: Partial<ReaderSnapshot>) {
    const next = { ...this.snapshot, error: null, ...change }
    this.snapshot = {
      ...next,
      position: (next.starts[next.index] ?? next.totalChars) + this.offset,
      secondsPerChar: estimateSeconds({ chars: 1, rate: Number(next.rate), measured: this.measured }),
    }
    for (const listener of this.listeners) listener()
  }

  private speak() {
    const run = ++this.run
    synth.cancel()
    this.refreshIfStale()
    const sentence = this.sentences[this.snapshot.index]
    if (!sentence) return this.stop()
    this.highlighter.showSentence(sentence)
    this.update({ state: 'playing' })

    const base = this.offset
    const utterance = new SpeechSynthesisUtterance(sentence.text.slice(base))
    this.utterance = utterance
    utterance.rate = Number(this.snapshot.rate)
    const voice = this.snapshot.voices.find(({ voiceURI }) => voiceURI === this.snapshot.voice)
    if (voice) {
      utterance.voice = voice
      utterance.lang = voice.lang
    }
    let startedAt: number | null = null
    utterance.onstart = () => {
      startedAt = performance.now()
    }
    utterance.onboundary = ({ name, charIndex, charLength }) => {
      if (run !== this.run || name !== 'word') return
      this.offset = base + charIndex
      this.highlighter.showWord({ sentence, from: this.offset, length: charLength })
      this.update({})
    }
    utterance.onend = () => {
      if (run !== this.run) return
      if (startedAt !== null) {
        this.measured = {
          chars: this.measured.chars + sentence.text.length - base,
          seconds: this.measured.seconds + (performance.now() - startedAt) / 1000,
        }
      }
      this.offset = 0
      this.update({ index: this.snapshot.index + 1 })
      this.speak()
    }
    utterance.onerror = ({ error }) => {
      if (run !== this.run) return
      this.pause()
      this.update({ error: `Speech failed: ${error}` })
    }
    // Chrome can drop speech queued in the same tick as cancel().
    setTimeout(() => {
      if (run === this.run && this.utterance) synth.speak(this.utterance)
    }, 60)
  }

  // Chrome's own pause() is unreliable, so cancel and remember the word instead.
  private pause() {
    this.run += 1
    synth.cancel()
    this.update({ state: 'paused' })
  }

  private silence = () => {
    this.run += 1
    synth.cancel()
    this.offset = 0
    this.highlighter.clear()
    this.update({ state: 'stopped', index: 0 })
  }

  private changeSettings(settings: Settings) {
    void chrome.storage.local.set(settings)
    this.measured = NO_PACE
    this.update(settings)
    if (this.snapshot.state === 'playing') this.speak()
  }

  private estimatePage = () => {
    if (this.snapshot.state !== 'stopped') return
    this.setSentences(collectSentences())
  }

  private loadVoices = () => {
    const language = (document.documentElement.lang || navigator.language).slice(0, 2)
    const matches = (voice: SpeechSynthesisVoice) => voice.lang.startsWith(language)
    // Only on-device voices: the others send the page's text to a server.
    const voices = synth
      .getVoices()
      .filter(({ localService }) => localService)
      .sort((a, b) => Number(matches(b)) - Number(matches(a)) || a.name.localeCompare(b.name))
    if (voices.some(({ voiceURI }) => voiceURI === this.snapshot.voice)) return this.update({ voices })
    const suitable = voices.filter(matches)
    const fallback =
      suitable.find((voice) => voice.default) ?? suitable.find(({ name }) => name.startsWith('Samantha')) ?? voices[0]
    // While the list is still empty, keep the saved voice so it can be matched once voices load.
    this.update({ voices, voice: fallback?.voiceURI ?? this.snapshot.voice })
  }

  // Apps such as Linear re-render while you read. Find the same sentence in the new page content.
  private refreshIfStale() {
    const { index } = this.snapshot
    const sentence = this.sentences[index]
    if (!sentence || this.readingSelection || isOnPage(sentence)) return
    const fresh = collectSentences()
    const [nearest] = fresh
      .flatMap(({ text }, i) => (text === sentence.text ? [i] : []))
      .sort((a, b) => Math.abs(a - index) - Math.abs(b - index))
    if (nearest === undefined) return
    this.setSentences(fresh, nearest)
  }

  private checkUrl = () => {
    if (pageUrl() === this.url) return
    this.url = pageUrl()
    this.setPicking(false)
    this.silence()
    clearTimeout(this.estimateTimer)
    this.estimateTimer = setTimeout(this.estimatePage, 1500) // give the new page time to render
  }

  private startAt({ clientX: x, clientY: y }: MouseEvent): boolean {
    const fresh = collectSentences()
    const index = sentenceAt({ sentences: fresh, x, y })
    if (index < 0) return false
    this.readingSelection = false
    this.offset = 0
    this.setSentences(fresh, index)
    this.speak()
    return true
  }

  /** Option/Alt-click starts reading from that sentence. */
  private onPageClick = (event: MouseEvent) => {
    if (!event.altKey || this.snapshot.picking || !this.startAt(event)) return
    event.preventDefault()
    event.stopPropagation()
  }

  private setPicking(picking: boolean) {
    if (picking === this.snapshot.picking) return
    const listen = picking ? window.addEventListener : window.removeEventListener
    for (const type of PRESS_EVENTS) listen(type, this.onPickPress, true)
    listen('mousemove', this.onPickMove, true)
    listen('keydown', this.onPickKey, true)
    document.documentElement.toggleAttribute('data-read-aloud-picking', picking)
    this.pickable = picking ? collectSentences() : []
    this.highlighter.showPick(undefined)
    this.update({ picking })
  }

  private onPickMove = (event: MouseEvent) => {
    const index = isInPlayer(event) ? -1 : sentenceAt({ sentences: this.pickable, x: event.clientX, y: event.clientY })
    this.highlighter.showPick(this.pickable[index])
  }

  // Blocks the whole press, not just the click, so links and editors on the page do not react.
  private onPickPress = (event: MouseEvent) => {
    if (isInPlayer(event)) return
    event.preventDefault()
    event.stopImmediatePropagation()
    if (event.type === 'click' && this.startAt(event)) this.setPicking(false)
  }

  private onPickKey = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return
    event.preventDefault()
    event.stopImmediatePropagation()
    this.setPicking(false)
  }
}
