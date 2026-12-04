import type { QuizHistoryEntry } from '../../../types'

export function makeEntries(count: number): QuizHistoryEntry[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `h${i + 1}`,
    certCode: 'DVA-C02',
    mode: 'preparation',
    startedAt: 0,
    finishedAt: 1,
    questionIds: ['q1'],
    answers: {},
    flags: [],
    result: { percentCorrect: 100, passed: true, timesCorrect: 1, totalAnswered: 1 },
  }))
}

export const idsFrom = (from: number, to: number): string[] =>
  Array.from({ length: to - from + 1 }, (_, i) => `h${from + i}`)

export const pageSizeCases = [
  { value: '5', entryCount: 25, expectedCount: 5 },
  { value: '25', entryCount: 30, expectedCount: 25 },
  { value: '100', entryCount: 120, expectedCount: 100 },
  { value: 'all', entryCount: 120, expectedCount: 120 },
]

export const controlsVisibilityCases = [
  { entryCount: 0, visible: false },
  { entryCount: 5, visible: false },
  { entryCount: 6, visible: true },
]
