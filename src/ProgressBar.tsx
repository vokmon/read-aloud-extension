import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { formatClock } from './estimate'
import type { Reader, ReaderSnapshot } from './reader'
import { sentenceIndexAt } from './timeline'

const SNAP_PIXELS = 8
const percent = (share: number) => `${share * 100}%`

interface Target {
  index: number
  /** Position along the bar, from 0 to 1. */
  at: number
}

/** A map of the page: marks show the headings, and pointing at it previews what is there. */
export function ProgressBar({ reader, snapshot }: { reader: Reader; snapshot: ReaderSnapshot }) {
  const { index, sections, marks, starts, totalChars, position, secondsPerChar } = snapshot
  const [target, setTarget] = useState<Target | null>(null)
  const [dragging, setDragging] = useState(false)

  const clockAt = (chars: number) => formatClock(chars * secondsPerChar)
  const sectionOf = (sentence: number) => sections.findLast((section) => section.index <= sentence)?.title
  const progress = totalChars ? position / totalChars : 0

  const targetFor = (event: PointerEvent<HTMLDivElement>): Target => {
    const { left, width } = event.currentTarget.getBoundingClientRect()
    const at = Math.min(1, Math.max(0, (event.clientX - left) / width))
    const distance = (mark: Target) => Math.abs(mark.at - at) * width
    const [nearest] = marks.filter((mark) => distance(mark) <= SNAP_PIXELS).sort((a, b) => distance(a) - distance(b))
    return nearest ?? { index: sentenceIndexAt({ starts, chars: at * totalChars }), at }
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging(true)
    setTarget(targetFor(event))
  }

  // Moves on release, so speech does not restart at every point along a drag.
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return
    setDragging(false)
    reader.jump(targetFor(event).index)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const to = {
      ArrowLeft: index - 1,
      ArrowDown: index - 1,
      ArrowRight: index + 1,
      ArrowUp: index + 1,
      Home: 0,
      End: starts.length - 1,
    }[event.key]
    if (to === undefined) return
    event.preventDefault()
    reader.jump(to)
  }

  const section = target && sectionOf(target.index)
  const text = target && reader.sentenceText(target.index)

  return (
    <div className="row">
      <span className="time">{clockAt(position)}</span>
      <div
        className="bar"
        role="slider"
        tabIndex={0}
        aria-label="Position in the page"
        aria-disabled={!starts.length}
        aria-valuemin={0}
        aria-valuemax={Math.max(0, starts.length - 1)}
        aria-valuenow={index}
        aria-valuetext={[sectionOf(index), `${clockAt(position)} of ${clockAt(totalChars)}`].filter(Boolean).join(', ')}
        onKeyDown={onKeyDown}
        onMouseDown={(event) => event.preventDefault()} // keeps the text selection on the page
        onPointerDown={onPointerDown}
        onPointerMove={(event) => setTarget(targetFor(event))}
        onPointerUp={onPointerUp}
        onPointerCancel={() => setDragging(false)}
        onPointerLeave={() => setTarget(null)}
      >
        <div className="track">
          <div className="fill" style={{ width: percent(progress) }} />
          {marks.map((mark) => (
            <div key={mark.index} className="mark" style={{ left: percent(mark.at) }} />
          ))}
        </div>
        <div className="thumb" style={{ left: percent(dragging && target ? target.at : progress) }} />
        {target && (
          // Shifting by its own share of the width keeps the preview within the bar.
          <div
            className="preview"
            style={{ left: percent(target.at), transform: `translateX(-${percent(target.at)})` }}
          >
            {section && <div className="title">{section}</div>}
            {text !== section && <div className="text">{text}</div>}
            <div className="time">{clockAt(starts[target.index] ?? 0)}</div>
          </div>
        )}
      </div>
      <span className="time">{clockAt(totalChars)}</span>
    </div>
  )
}
