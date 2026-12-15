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
  pressed?: boolean
  children: ReactNode
}

function Control({ title, pressed, ...props }: ControlProps) {
  // Preventing mousedown keeps the text selection on the page when a button is pressed.
  return (
    <button
      title={title}
      aria-label={title}
      aria-pressed={pressed}
      onMouseDown={(event) => event.preventDefault()}
      {...props}
    />
  )
}

function statusText({ state, picking, total, secondsLeft, voices, error }: ReaderSnapshot): string {
  if (error) return error
  if (!voices.length) return 'No offline voices: add one in your system speech settings'
  if (!total) return 'No readable text found'
  if (picking) return 'Click a sentence'
  const time = formatTime(secondsLeft)
  return state === 'stopped' ? `About ${time}` : `${time} left`
}

function TargetIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <circle cx="8" cy="8" r="4.6" />
      <circle cx="8" cy="8" r="1" fill="currentColor" />
      <path d="M8 .8v3M8 12.2v3M.8 8h3M12.2 8h3" strokeLinecap="round" />
    </svg>
  )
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
  const { state, rate, voice, voices, picking } = snapshot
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
        <Control
          title="Choose where to start"
          className="pick"
          onClick={reader.togglePicking}
          disabled={!voices.length}
          pressed={picking}
        >
          <TargetIcon />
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
