import type { Question, QuestionAnswer, QuizHistoryEntry } from '../../types'

function makeQuestion(id: string, options: string[] = ['A', 'B']): Question {
  return { id, question: `Question ${id}`, options, answers: 'A', topic: 't1' }
}

export const replayQuestions: Question[] = [
  makeQuestion('q1'),
  makeQuestion('q2'),
  makeQuestion('q3'),
  makeQuestion('qx', ['', '  ']),
]

export const answer = (correct: boolean): QuestionAnswer => ({ selected: ['A'], correct, answeredAt: 1 })

export function makeReplayEntry(
  questionIds: string[],
  answers: Record<string, QuestionAnswer> = {},
  flags: string[] = [],
): QuizHistoryEntry {
  return {
    id: 'entry',
    certCode: 'DVA-C02',
    mode: 'preparation',
    startedAt: 0,
    finishedAt: 1000,
    questionIds,
    answers,
    flags,
    result: { percentCorrect: 0, passed: false, timesCorrect: 0, totalAnswered: questionIds.length },
  }
}

const malformedAnswer = { selected: [], answeredAt: 1, correct: 'yes' } as unknown as QuestionAnswer

export const replaySetCases: {
  name: string
  entry: QuizHistoryEntry
  flaggedIds: string[]
  wrong: string[]
  flagged: string[]
}[] = [
  {
    name: 'a question with no answer is wrong',
    entry: makeReplayEntry(['q1', 'q2'], { q1: answer(true) }),
    flaggedIds: [],
    wrong: ['q2'],
    flagged: [],
  },
  {
    name: 'an incorrect answer is wrong',
    entry: makeReplayEntry(['q1', 'q2'], { q1: answer(false), q2: answer(true) }),
    flaggedIds: [],
    wrong: ['q1'],
    flagged: [],
  },
  {
    name: 'a correct answer is not wrong',
    entry: makeReplayEntry(['q1', 'q2'], { q1: answer(true), q2: answer(true) }),
    flaggedIds: [],
    wrong: [],
    flagged: [],
  },
  {
    name: 'a malformed answer is wrong without throwing',
    entry: makeReplayEntry(['q1'], { q1: malformedAnswer }),
    flaggedIds: [],
    wrong: ['q1'],
    flagged: [],
  },
  {
    name: 'a live flag on a question of the entry is flagged',
    entry: makeReplayEntry(['q1', 'q2'], { q1: answer(true), q2: answer(true) }),
    flaggedIds: ['q2'],
    wrong: [],
    flagged: ['q2'],
  },
  {
    name: 'a live flag outside questionIds is ignored',
    entry: makeReplayEntry(['q1', 'q2'], { q1: answer(true), q2: answer(true) }),
    flaggedIds: ['q3'],
    wrong: [],
    flagged: [],
  },
  {
    name: 'duplicate ids are counted once',
    entry: makeReplayEntry(['q1', 'q1', 'q2'], { q1: answer(false), q2: answer(true) }),
    flaggedIds: ['q1', 'q1'],
    wrong: ['q1'],
    flagged: ['q1'],
  },
  {
    name: 'an id missing from the bundle is dropped',
    entry: makeReplayEntry(['q1', 'gone'], {}),
    flaggedIds: ['gone'],
    wrong: ['q1'],
    flagged: [],
  },
  {
    name: 'an unanswerable question is dropped',
    entry: makeReplayEntry(['q1', 'qx'], {}),
    flaggedIds: ['qx'],
    wrong: ['q1'],
    flagged: [],
  },
]
