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

export function formatTime(seconds: number): string {
  if (seconds < 60) return `${Math.max(5, Math.ceil(seconds / 5) * 5)} sec`
  const minutes = Math.round(seconds / 60)
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`
}
