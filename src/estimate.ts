export interface Pace {
  chars: number
  seconds: number
}

const TYPICAL_CHARS_PER_SECOND = 14
const TYPICAL_WEIGHT_CHARS = 300

/** Starts from a typical pace, then leans on the measured one as more is read. */
export function estimateSeconds({ chars, rate, measured }: { chars: number; rate: number; measured: Pace }): number {
  const typicalSeconds = TYPICAL_WEIGHT_CHARS / (TYPICAL_CHARS_PER_SECOND * rate)
  return (chars * (typicalSeconds + measured.seconds)) / (TYPICAL_WEIGHT_CHARS + measured.chars)
}

/** Formats like a media player: 4:05 or 1:02:30. */
export function formatClock(seconds: number): string {
  const whole = Math.round(seconds)
  const hours = Math.floor(whole / 3600)
  const minutes = Math.floor(whole / 60) % 60
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${hours ? `${hours}:${pad(minutes)}` : minutes}:${pad(whole % 60)}`
}
