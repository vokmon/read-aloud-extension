import { expect, test } from 'bun:test'
import { groupVoices, pickVoice, voiceLabel } from '../src/voices'

const voice = (name: string, lang: string) => ({ name, lang, voiceURI: name, default: false })
const voices = groupVoices({
  voices: [
    voice('Albert', 'en-US'),
    voice('Daniel', 'en-GB'),
    voice('Samantha', 'en-US'),
    voice('Ava (Premium)', 'en-US'),
    voice('Kanya', 'th-TH'),
  ],
  locales: ['en-US'],
})

test('groupVoices puts natural voices in the preferred accent first and novelty voices last', () => {
  expect(voices.en?.map(({ name }) => name)).toEqual(['Ava (Premium)', 'Samantha', 'Daniel', 'Albert'])
  expect(voices.th?.map(({ name }) => name)).toEqual(['Kanya'])
})

test('pickVoice uses the favourite only while it is installed', () => {
  expect(pickVoice({ voices, language: 'en', favourites: { en: 'Daniel' } })?.name).toBe('Daniel')
  expect(pickVoice({ voices, language: 'en', favourites: { en: 'Removed' } })?.name).toBe('Ava (Premium)')
  expect(pickVoice({ voices, language: 'fr', favourites: {} })).toBeUndefined()
})

test('voiceLabel', () => {
  expect(voiceLabel(voice('Eddy (English (UK))', 'en-GB'))).toBe('Eddy (United Kingdom)')
  expect(voiceLabel(voice('Microsoft David - English (United States)', 'en-US'))).toBe('David (United States)')
  expect(voiceLabel(voice('Ava (Premium)', 'en-US'))).toBe('Ava (Premium) (United States)')
})
