import type { QuizHistoryEntry } from '../../src/types'

const MINUTE = 60_000

function preparationEntry(id: string, questionId: string, finishedAt: Date, lastedMinutes: number): QuizHistoryEntry {
  const finished = finishedAt.getTime()
  return {
    id,
    certCode: 'DVA-C02',
    mode: 'preparation',
    startedAt: finished - lastedMinutes * MINUTE,
    finishedAt: finished,
    questionIds: [questionId],
    answers: { [questionId]: { selected: ['A'], correct: true, answeredAt: finished - MINUTE } },
    flags: [],
    result: { percentCorrect: 100, passed: true, timesCorrect: 1, totalAnswered: 1 },
  }
}
const laterFinishedAt = new Date('2026-12-08T20:50:00.000Z')
export const earlierFinishedAt = new Date('2026-12-08T20:29:00.000Z')

export const historyToMerge: QuizHistoryEntry[] = [
  preparationEntry('later', '1', laterFinishedAt, 11),
  preparationEntry('earlier', '2', earlierFinishedAt, 5),
]

export const mergedDuration = '16 min'
