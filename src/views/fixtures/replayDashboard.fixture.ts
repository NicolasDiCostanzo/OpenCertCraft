import type { Question, QuizHistoryEntry, QuizSessionState } from '../../types'
import { answer, makeReplayEntry } from '../../utils/fixtures/replaySets.fixture'

export const replayBank: Question[] = ['q1', 'q2', 'q3'].map((id) => ({
  id,
  question: `Question ${id}`,
  options: ['A', 'B'],
  answers: 'A',
  topic: 'Security',
}))

export const replayEntry: QuizHistoryEntry = {
  ...makeReplayEntry(['q1', 'q2', 'q3'], { q1: answer(false), q2: answer(true), q3: answer(false) }),
  certCode: 'TEST',
  mode: 'preparation',
}

export function makeSession(certCode: string, finished: boolean): QuizSessionState {
  return {
    certCode,
    mode: 'preparation',
    questions: replayBank.slice(0, 1),
    currentIndex: 0,
    answers: {},
    flags: [],
    startedAt: 0,
    finished,
  }
}

export const confirmationCases: { name: string; certCode: string }[] = [
  { name: 'of this cert', certCode: 'TEST' },
  { name: 'of another cert', certCode: 'OTHER' },
]
