import type { QuestionAnswer, QuizHistoryEntry } from '../../types'

const result = { percentCorrect: 0, passed: false, timesCorrect: 0, totalAnswered: 1 }

export const newerAnswer: QuestionAnswer = { selected: ['A'], correct: true, answeredAt: 9000 }
const olderAnswer: QuestionAnswer = { selected: ['B'], correct: false, answeredAt: 3500 }

export const mergedEntryFinishedEarlier: QuizHistoryEntry = {
  id: 'merged',
  certCode: 'TEST',
  mode: 'preparation',
  startedAt: 1000,
  finishedAt: 2000,
  questionIds: ['q1'],
  answers: { q1: newerAnswer },
  flags: [],
  result,
}

export const entryFinishedLater: QuizHistoryEntry = {
  id: 'later',
  certCode: 'TEST',
  mode: 'preparation',
  startedAt: 3000,
  finishedAt: 4000,
  questionIds: ['q1'],
  answers: { q1: olderAnswer },
  flags: [],
  result,
}

export const entryLeftUnanswered: QuizHistoryEntry = {
  id: 'unanswered',
  certCode: 'TEST',
  mode: 'preparation',
  startedAt: 9500,
  finishedAt: 10_000,
  questionIds: ['q1'],
  answers: {},
  flags: [],
  result,
}
