import type { Question, QuestionAnswer, QuizHistoryEntry } from '../../../types'
import { makeReplayEntry, replayQuestions } from '../../../utils/fixtures/replaySets.fixture'

export { replayQuestions }

const answer = (correct: boolean): QuestionAnswer => ({ selected: ['A'], correct, answeredAt: 1 })

export const mixedEntry = makeReplayEntry(['q1', 'q2', 'q3'], { q1: answer(false), q2: answer(true), q3: answer(false) })

export const mixedFlaggedIds = ['q2', 'q3']

export const hiddenControlsCases: { name: string; entry: QuizHistoryEntry; questions: Question[] | undefined }[] = [
  {
    name: 'every answer is correct and nothing is flagged',
    entry: makeReplayEntry(['q1', 'q2'], { q1: answer(true), q2: answer(true) }),
    questions: replayQuestions,
  },
  { name: 'the questions are not provided', entry: mixedEntry, questions: undefined },
]

export const disabledToggleCases: {
  name: string
  entry: QuizHistoryEntry
  flaggedIds: string[]
  disabled: { wrong: boolean; flagged: boolean }
}[] = [
  {
    name: 'nothing is flagged',
    entry: makeReplayEntry(['q1', 'q2'], { q1: answer(false), q2: answer(true) }),
    flaggedIds: [],
    disabled: { wrong: false, flagged: true },
  },
  {
    name: 'every answer is correct',
    entry: makeReplayEntry(['q1', 'q2'], { q1: answer(true), q2: answer(true) }),
    flaggedIds: ['q1'],
    disabled: { wrong: true, flagged: false },
  },
]

export const selectionCases: { ticked: ('wrong' | 'flagged')[]; expected: string[] }[] = [
  { ticked: ['wrong'], expected: ['q1', 'q3'] },
  { ticked: ['flagged'], expected: ['q2', 'q3'] },
  { ticked: ['wrong', 'flagged'], expected: ['q1', 'q3', 'q2'] },
]
