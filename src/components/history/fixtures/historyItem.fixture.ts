import type { QuizHistoryEntry } from '../../../types'

const MINUTE = 60_000
const HOUR = 60 * MINUTE

interface DurationCase {
  label: string
  entry: Partial<QuizHistoryEntry>
}

export const shownDurationCases: (DurationCase & { expected: string })[] = [
  {
    label: 'durationMs is shorter than the span',
    entry: { startedAt: 0, finishedAt: 3 * HOUR, durationMs: 5 * MINUTE },
    expected: '5 min',
  },
  {
    label: 'durationMs is longer than the span',
    entry: { startedAt: 0, finishedAt: 5 * MINUTE, durationMs: 2 * HOUR },
    expected: '2 h 00 min',
  },
  {
    label: 'durationMs is set while the timestamps are inverted',
    entry: { startedAt: 2000, finishedAt: 1000, durationMs: 5 * MINUTE },
    expected: '5 min',
  },
]

export const hiddenDurationCases: DurationCase[] = [
  {
    label: 'durationMs is negative, even with a valid span',
    entry: { startedAt: 0, finishedAt: 5 * MINUTE, durationMs: -1 },
  },
]
