const LATIN_DEFAULT = 'en'
const MIN_SHARE = 0.2 // enough of another script that a Latin-script voice could not read it

// The first language is the one to assume when the page itself is in none of them.
const SCRIPTS = [
  { languages: ['th'], pattern: /\p{Script=Thai}/gu },
  { languages: ['ko'], pattern: /\p{Script=Hangul}/gu },
  { languages: ['zh', 'ja'], pattern: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu },
  { languages: ['ar', 'fa', 'ur'], pattern: /\p{Script=Arabic}/gu },
  { languages: ['he'], pattern: /\p{Script=Hebrew}/gu },
  { languages: ['el'], pattern: /\p{Script=Greek}/gu },
  { languages: ['hi', 'mr', 'ne'], pattern: /\p{Script=Devanagari}/gu },
  { languages: ['ru', 'uk', 'bg', 'sr', 'mk', 'be', 'kk', 'mn'], pattern: /\p{Script=Cyrillic}/gu },
]
const KANA = /[\p{Script=Hiragana}\p{Script=Katakana}]/u
const OLD_CODES: Record<string, string> = { iw: 'he', in: 'id', no: 'nb', tl: 'fil' }

/** "en-GB" becomes "en". Voices and detectors spell some languages differently, so those are aligned. */
export function baseLanguage(tag: string): string {
  const base = tag.toLowerCase().split(/[-_]/)[0] ?? ''
  return OLD_CODES[base] ?? base
}

export function languageName(language: string): string {
  return new Intl.DisplayNames(undefined, { type: 'language', fallback: 'code' }).of(language) ?? language
}

const count = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0

/** The page's language, unless this sentence is clearly written in another script. */
export function sentenceLanguage({ text, pageLanguage }: { text: string; pageLanguage: string }): string {
  const letters = count(text, /[\p{L}\p{M}]/gu)
  if (!letters) return pageLanguage
  const [main] = SCRIPTS.map(({ languages, pattern }) => ({ languages, share: count(text, pattern) / letters })).sort(
    (a, b) => b.share - a.share,
  )
  if (main && main.share >= MIN_SHARE) {
    if (main.languages.includes(pageLanguage)) return pageLanguage
    if (main.languages.includes('ja') && KANA.test(text)) return 'ja'
    return main.languages[0] ?? pageLanguage
  }
  const pageIsLatin = !SCRIPTS.some(({ languages }) => languages.includes(pageLanguage))
  return pageIsLatin ? pageLanguage : LATIN_DEFAULT
}

/** Detects the main language of some text. Chrome does this on the device. */
export async function detectLanguage(text: string): Promise<string> {
  const { isReliable, languages } = await chrome.i18n.detectLanguage(text)
  const [main] = languages.toSorted((a, b) => b.percentage - a.percentage)
  if (isReliable && main && main.language !== 'und') return main.language
  return document.documentElement.lang || navigator.language
}
