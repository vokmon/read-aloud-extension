import { useSyncExternalStore, type ReactNode } from 'react'
import { formatTime } from './estimate'
import type { Reader, ReaderSnapshot } from './reader'

const RATES = ['0.75', '1', '1.25', '1.5', '1.75', '2']
const PLAY_LABEL = { playing: 'Pause', paused: 'Resume', stopped: 'Play' }

interface ControlProps {
  title: string
  onClick: () => void
  disabled?: boolean
  className?: string
  children: ReactNode
}

function Control({ title, ...props }: ControlProps) {
  // Preventing mousedown keeps the text selection on the page when a button is pressed.
  return <button title={title} aria-label={title} onMouseDown={(event) => event.preventDefault()} {...props} />
}

function statusText({ state, index, total, secondsLeft, voices, error }: ReaderSnapshot): string {
  if (error) return error
  if (!voices.length) return 'No offline voices: add one in your system speech settings'
  if (!total) return 'No readable text found'
  const time = formatTime(secondsLeft)
  return state === 'stopped' ? `About ${time}` : `${index + 1} / ${total} · ${time} left`
}

function JumpBar({ snapshot, onJump }: { snapshot: ReaderSnapshot; onJump: (index: number) => void }) {
  const { index, total, sections } = snapshot
  const current = sections.findLast((section) => section.index <= index)

  return (
    <div className="row">
      <input
        type="range"
        title="Drag to move through the page"
        aria-label="Position in the page"
        aria-valuetext={`Sentence ${index + 1} of ${total}`}
        min={0}
        max={Math.max(0, total - 1)}
        value={index}
        disabled={!total}
        onChange={(event) => onJump(Number(event.target.value))}
      />
      {sections.length > 0 && (
        <select
          className="sections"
          title="Jump to section"
          aria-label="Jump to section"
          value={current?.index ?? ''}
          onChange={(event) => onJump(Number(event.target.value))}
        >
          {!current && (
            <option value="" disabled>
              Jump to section
            </option>
          )}
          {sections.map((section) => (
            <option key={section.index} value={section.index}>
              {section.title}
            </option>
          ))}
        </select>
      )}
    </div>
  )
}

export function Player({ reader, onClose }: { reader: Reader; onClose: () => void }) {
  const snapshot = useSyncExternalStore(reader.subscribe, reader.getSnapshot)
  const { state, rate, voice, voices } = snapshot
  const stopped = state === 'stopped'

  return (
    <div className="player">
      <JumpBar snapshot={snapshot} onJump={reader.jump} />
      <div className="row">
        <Control title="Previous sentence" onClick={reader.previous} disabled={stopped}>
          ⏮
        </Control>
        <Control title="Play or pause" className="main" onClick={reader.toggle} disabled={!voices.length}>
          {PLAY_LABEL[state]}
        </Control>
        <Control title="Next sentence" onClick={reader.next} disabled={stopped}>
          ⏭
        </Control>
        <Control title="Stop" onClick={reader.stop} disabled={stopped}>
          Stop
        </Control>
        <Control title="Read again from the start" onClick={reader.restart} disabled={!voices.length}>
          Restart
        </Control>
        <span className="status">{statusText(snapshot)}</span>
        <select title="Speed" aria-label="Speed" value={rate} onChange={(event) => reader.setRate(event.target.value)}>
          {RATES.map((value) => (
            <option key={value} value={value}>
              {value}×
            </option>
          ))}
        </select>
        <select
          title="Voice"
          aria-label="Voice"
          value={voice}
          onChange={(event) => reader.setVoice(event.target.value)}
        >
          {voices.map(({ voiceURI, name, lang }) => (
            <option key={voiceURI} value={voiceURI}>
              {name} ({lang})
            </option>
          ))}
        </select>
        <Control title="Close" onClick={onClose}>
          ✕
        </Control>
      </div>
    </div>
  )
}
