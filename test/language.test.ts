import { expect, test } from 'bun:test'
import { baseLanguage, sentenceLanguage } from '../src/language'

test('baseLanguage', () => {
  expect(baseLanguage('en-GB')).toBe('en')
  expect(baseLanguage('th_TH')).toBe('th')
  expect(baseLanguage('iw')).toBe('he')
})

test.each([
  ['Plain English.', 'en', 'en'],
  ['Une phrase simple.', 'fr', 'fr'],
  ['สวัสดีครับ วันนี้อากาศดี', 'en', 'th'],
  ['เปิด pull request บน GitHub แล้วรอรีวิว', 'en', 'th'],
  ['An English sentence.', 'th', 'en'],
  ['The word สวัสดี means hello in the Thai language.', 'en', 'en'],
  ['これは日本語です。', 'en', 'ja'],
  ['東京都', 'ja', 'ja'],
  ['你好，世界', 'en', 'zh'],
  ['Привіт, світе', 'uk', 'uk'],
  ['2024', 'th', 'th'],
])('sentenceLanguage: %s on a page in %s is %s', (text, pageLanguage, expected) => {
  expect(sentenceLanguage({ text, pageLanguage })).toBe(expected)
})
