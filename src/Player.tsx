import { useSyncExternalStore, type ReactNode } from 'react'
import { ProgressBar } from './ProgressBar'
import type { Reader, ReaderSnapshot } from './reader'
import { neighbourSections } from './timeline'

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

function statusText({ picking, starts, voices, error }: ReaderSnapshot): string {
  if (error) return error
  if (!voices.length) return 'No offline voices: add one in your system speech settings'
  if (!starts.length) return 'No readable text found'
  return picking ? 'Click a sentence' : ''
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

export function Player({ reader, onClose }: { reader: Reader; onClose: () => void }) {
  const snapshot = useSyncExternalStore(reader.subscribe, reader.getSnapshot)
  const { state, rate, voice, voices, picking } = snapshot
  const stopped = state === 'stopped'
  const { previous, next } = neighbourSections(snapshot)

  return (
    <div className="player">
      <ProgressBar reader={reader} snapshot={snapshot} />
      <div className="row">
        <Control
          title="Previous section"
          onClick={() => previous !== undefined && reader.jump(previous)}
          disabled={previous === undefined}
        >
          ⏮
        </Control>
        <Control title="Previous sentence" onClick={reader.previous} disabled={stopped}>
          ‹
        </Control>
        <Control title="Play or pause" className="main" onClick={reader.toggle} disabled={!voices.length}>
          {PLAY_LABEL[state]}
        </Control>
        <Control title="Next sentence" onClick={reader.next} disabled={stopped}>
          ›
        </Control>
        <Control
          title="Next section"
          onClick={() => next !== undefined && reader.jump(next)}
          disabled={next === undefined}
        >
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
