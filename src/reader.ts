import { estimateSeconds, type Pace } from './estimate'
import { Highlighter } from './highlighter'
import { baseLanguage, detectLanguage, sentenceLanguage } from './language'
import { pauseBetween } from './pauses'
import { sectionMarks, sentenceStarts, type Mark } from './timeline'
import { collectSentences, findSections, isOnPage, sentenceAt, type Section, type Sentence } from './pageText'
import { groupVoices, pickVoice, type VoicesByLanguage } from './voices'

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
  /** AUTO, or the language the user chose for this page. */
  language: string
  pageLanguage: string
  voices: VoicesByLanguage
  /** The user's chosen voice for each language. */
  favourites: Record<string, string>
  /** Waiting for a click on the sentence to start from. */
  picking: boolean
  error: string | null
}

interface Settings {
  rate?: string
  favourites?: Record<string, string>
}

export const AUTO = 'auto'
const DETECTION_SAMPLE = 5000 // characters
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
  private detected = ''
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
    language: AUTO,
    pageLanguage: baseLanguage(document.documentElement.lang || navigator.language),
    voices: {},
    favourites: {},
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
    const saved = await chrome.storage.local.get<Settings>(['rate', 'favourites'])
    this.update({ rate: saved.rate ?? '1', favourites: saved.favourites ?? {} })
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
    if (this.sentences.length) void this.begin()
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
  setFavourite = ({ language, voiceURI }: { language: string; voiceURI: string }) =>
    this.changeSettings({ favourites: { ...this.snapshot.favourites, [language]: voiceURI } })

  /** Applies to this page only, so the next page is detected afresh. */
  setLanguage = (language: string) => this.applyVoiceChange({ language })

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

  /** Starts on newly collected text, which may be in a different language. */
  private async begin() {
    const run = ++this.run
    synth.cancel()
    await this.detectLanguage()
    if (run === this.run) this.speak()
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
    const voice = this.voiceFor(sentence.text)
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
      const index = this.snapshot.index + 1
      const pause = pauseBetween({ current: sentence, next: this.sentences[index], rate: utterance.rate })
      if (startedAt !== null) {
        this.measured = {
          chars: this.measured.chars + sentence.text.length - base,
          seconds: this.measured.seconds + (performance.now() - startedAt + pause) / 1000,
        }
      }
      // Moves on before the pause, so pausing during the silence resumes at the next sentence.
      this.offset = 0
      this.update({ index })
      setTimeout(() => run === this.run && this.speak(), pause)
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
    this.applyVoiceChange(settings)
  }

  private applyVoiceChange(change: Partial<ReaderSnapshot>) {
    this.measured = NO_PACE
    this.update(change)
    if (this.snapshot.state === 'playing') this.speak()
  }

  private estimatePage = () => {
    if (this.snapshot.state !== 'stopped') return
    this.setSentences(collectSentences())
    void this.detectLanguage()
  }

  private loadVoices = () => {
    // Only on-device voices: the others send the page's text to a server.
    const voices = synth.getVoices().filter(({ localService }) => localService)
    // Detection says "zh-Hant" for Traditional Chinese, but voices are labelled by place.
    const detected = this.detected === 'zh-Hant' ? 'zh-TW' : this.detected
    const locales = [detected, document.documentElement.lang, ...navigator.languages].filter((tag) => tag.includes('-'))
    this.update({ voices: groupVoices({ voices, locales }) })
  }

  private async detectLanguage() {
    const sample = this.sentences
      .map(({ text }) => text)
      .join(' ')
      .slice(0, DETECTION_SAMPLE)
    this.detected = await detectLanguage(sample)
    this.update({ pageLanguage: baseLanguage(this.detected) })
    this.loadVoices()
  }

  private voiceFor(text: string): SpeechSynthesisVoice | undefined {
    const { voices, language, pageLanguage, favourites } = this.snapshot
    const pick = (wanted: string) => pickVoice({ voices, language: wanted, favourites })
    const main = language === AUTO ? pageLanguage : language
    const wanted = language === AUTO ? sentenceLanguage({ text, pageLanguage }) : language
    // Always name a voice: left to itself, Chrome may choose one that sends the text to a server.
    return pick(wanted) ?? pick(main) ?? Object.values(voices)[0]?.[0]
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
    void this.begin()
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
