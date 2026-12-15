import { baseLanguage } from './language'

export type Voice = Pick<SpeechSynthesisVoice, 'name' | 'lang' | 'voiceURI' | 'default'>
export type VoicesByLanguage<V extends Voice = SpeechSynthesisVoice> = Record<string, V[]>

// macOS ships these joke and robotic voices alongside the natural ones.
const BASIC = new Set(
  (
    'Albert,Bad News,Bahh,Bells,Boing,Bubbles,Cellos,Deranged,Fred,Good News,Hysterical,Jester,Junior,Kathy,Organ,' +
    'Pipe Organ,Princess,Ralph,Superstar,Trinoids,Whisper,Wobble,Zarvox,' +
    'Eddy,Flo,Grandma,Grandpa,Reed,Rocko,Sandy,Shelley'
  ).split(','),
)

/** "Eddy (English (US))" and "Microsoft David - English (United States)" become "Eddy" and "David". */
export function shortName({ name }: Voice): string {
  return name
    .replace(/^Microsoft /, '')
    .replace(/ - .*$/, '')
    .replace(/ \((?!Enhanced|Premium).*$/, '')
}

export function isBasic(voice: Voice): boolean {
  return BASIC.has(shortName(voice))
}

/** For example "Daniel (United Kingdom)". */
export function voiceLabel(voice: Voice): string {
  const region = /[-_]([A-Za-z]{2})\b/.exec(voice.lang)?.[1]?.toUpperCase()
  const place = region && new Intl.DisplayNames(undefined, { type: 'region', fallback: 'code' }).of(region)
  return place ? `${shortName(voice)} (${place})` : shortName(voice)
}

/** Groups voices by language, best first. `locales` lists the preferred accents, such as "en-GB". */
export function groupVoices<V extends Voice>({
  voices,
  locales,
}: {
  voices: V[]
  locales: string[]
}): VoicesByLanguage<V> {
  const normal = (tag: string) => tag.toLowerCase().replace('_', '-')
  const wanted = locales.map(normal)
  const accent = ({ lang }: V) => {
    const at = wanted.indexOf(normal(lang))
    return at < 0 ? wanted.length : at
  }
  const quality = ({ name }: V) => (name.includes('Premium') ? 0 : name.includes('Enhanced') ? 1 : 2)
  const sorted = voices.toSorted(
    (a, b) =>
      Number(isBasic(a)) - Number(isBasic(b)) ||
      accent(a) - accent(b) ||
      quality(a) - quality(b) ||
      Number(b.default) - Number(a.default) ||
      Number(shortName(b) === 'Samantha') - Number(shortName(a) === 'Samantha') || // the best standard US English voice on macOS
      a.name.localeCompare(b.name),
  )
  const groups: VoicesByLanguage<V> = {}
  for (const voice of sorted) (groups[baseLanguage(voice.lang)] ??= []).push(voice)
  return groups
}

/** The user's choice for the language if it is still installed, otherwise the best one. */
export function pickVoice<V extends Voice>({
  voices,
  language,
  favourites,
}: {
  voices: VoicesByLanguage<V>
  language: string
  favourites: Record<string, string>
}): V | undefined {
  const options = voices[language]
  return options?.find(({ voiceURI }) => voiceURI === favourites[language]) ?? options?.[0]
}
