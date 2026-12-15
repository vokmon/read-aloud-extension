import { useState } from 'react'
import { languageName } from './language'
import { AUTO, type Reader, type ReaderSnapshot } from './reader'
import { isBasic, pickVoice, shortName, voiceLabel } from './voices'

/** A button showing the current voice. It opens a panel to change the language, then the voice. */
export function VoicePicker({ reader, snapshot }: { reader: Reader; snapshot: ReaderSnapshot }) {
  const { voices, language, pageLanguage, favourites } = snapshot
  const [open, setOpen] = useState(false)
  const active = language === AUTO ? pageLanguage : language
  const options = voices[active] ?? []
  const voice = pickVoice({ voices, language: active, favourites })
  const languages = Object.keys(voices)
    .map((code) => ({ code, name: languageName(code) }))
    .sort((a, b) => a.name.localeCompare(b.name))
  const groups = [
    { label: 'Voices', voices: options.filter((option) => !isBasic(option)) },
    { label: 'Basic and novelty', voices: options.filter(isBasic) },
  ].filter((group) => group.voices.length)

  return (
    <div className="picker" onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}>
      <button
        className="voice"
        title="Language and voice"
        aria-expanded={open}
        onMouseDown={(event) => event.preventDefault()} // keeps the text selection on the page
        onClick={() => setOpen(!open)}
      >
        <span>
          {languageName(active)} · {voice ? shortName(voice) : 'no voice'}
        </span>{' '}
        ▾
      </button>
      {open && (
        <div className="panel">
          <label>
            Language
            <select value={language} onChange={(event) => reader.setLanguage(event.target.value)}>
              <option value={AUTO}>Automatic ({languageName(pageLanguage)})</option>
              <hr />
              {languages.map(({ code, name }) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Voice
            <select
              value={voice?.voiceURI ?? ''}
              disabled={!voice}
              onChange={(event) => reader.setFavourite({ language: active, voiceURI: event.target.value })}
            >
              {groups.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.voices.map((option) => (
                    <option key={option.voiceURI} value={option.voiceURI}>
                      {voiceLabel(option)}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          {!voice && <p>Add a {languageName(active)} voice in your system speech settings.</p>}
        </div>
      )}
    </div>
  )
}
