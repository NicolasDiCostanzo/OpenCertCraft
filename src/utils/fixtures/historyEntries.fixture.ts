import type { ExamInfo, Question, QuizHistoryEntry } from '../../types'

export const mergeExam: ExamInfo = {
  name: 'DVA-C02',
  code: 'DVA-C02',
  totalQuestions: 65,
  timeLimitMinutes: 130,
  passingScore: { passingScore: 720, scale: 1000 },
}

export const mergeQuestions: Question[] = ['q1', 'q2', 'q3', 'q4'].map((id) => ({
  id,
  question: `Question ${id}`,
  options: ['A', 'B'],
  answers: 'A',
  topic: 't1',
}))

type AnswerSpec = Record<string, [correct: boolean, answeredAt: number]>

export function makeMergeEntry(
  id: string,
  startedAt: number,
  finishedAt: number,
  answered: AnswerSpec,
  flags: string[] = [],
): QuizHistoryEntry {
  return {
    id,
    certCode: 'DVA-C02',
    mode: 'preparation',
    startedAt,
    finishedAt,
    questionIds: Object.keys(answered),
    answers: Object.fromEntries(
      Object.entries(answered).map(([qid, [correct, answeredAt]]) => [
        qid,
        { selected: [correct ? 'A' : 'B'], correct, answeredAt },
      ]),
    ),
    flags,
    result: { percentCorrect: 0, passed: false, timesCorrect: 0, totalAnswered: Object.keys(answered).length },
  }
}

export const mergeCases: { name: string; entries: QuizHistoryEntry[]; expected: Partial<QuizHistoryEntry> }[] = [
  {
    name: 'disjoint entries are concatenated and rescored',
    entries: [
      makeMergeEntry('a', 0, 1000, { q1: [true, 500] }),
      makeMergeEntry('b', 5000, 7000, { q2: [false, 6000] }),
    ],
    expected: {
      questionIds: ['q1', 'q2'],
      result: { percentCorrect: 50, passed: false, timesCorrect: 1, totalAnswered: 2, projectedScaledScore: 500 },
    },
  },
  {
    name: 'a repeated question keeps its latest answer whatever the input order',
    entries: [
      makeMergeEntry('b', 5000, 7000, { q1: [true, 6000], q2: [true, 6500] }),
      makeMergeEntry('a', 0, 1000, { q1: [false, 500] }),
    ],
    expected: {
      questionIds: ['q1', 'q2'],
      answers: {
        q1: { selected: ['A'], correct: true, answeredAt: 6000 },
        q2: { selected: ['A'], correct: true, answeredAt: 6500 },
      },
      result: { percentCorrect: 100, passed: true, timesCorrect: 2, totalAnswered: 2, projectedScaledScore: 1000 },
    },
  },
  {
    name: 'a question left unanswered in a later source is wrong, whatever it was before',
    entries: [
      makeMergeEntry('a', 0, 1000, { q1: [true, 500] }),
      { ...makeMergeEntry('b', 5000, 7000, {}), questionIds: ['q1'] },
    ],
    expected: {
      answers: { q1: { selected: [], correct: false, answeredAt: 7000 } },
      result: { percentCorrect: 0, passed: false, timesCorrect: 0, totalAnswered: 1, projectedScaledScore: 0 },
    },
  },
  {
    name: 'flags are the deduplicated union',
    entries: [
      makeMergeEntry('a', 0, 1000, { q1: [true, 500] }, ['q1']),
      makeMergeEntry('b', 5000, 7000, { q2: [true, 6000] }, ['q1', 'q2']),
    ],
    expected: { flags: ['q1', 'q2'] },
  },
  {
    name: 'startedAt is the oldest start and finishedAt the oldest finish, whatever the gap between them',
    entries: [
      makeMergeEntry('a', 0, 1000, { q1: [true, 500] }),
      makeMergeEntry('b', 5000, 7000, { q2: [true, 6000] }),
    ],
    expected: { startedAt: 0, finishedAt: 1000, durationMs: 3000 },
  },
  {
    name: 'three entries in any order take the oldest start and the oldest finish',
    entries: [
      makeMergeEntry('c', 100_000, 103_000, { q3: [true, 101_000] }),
      makeMergeEntry('a', 0, 1000, { q1: [true, 500] }),
      makeMergeEntry('b', 10_000, 12_000, { q2: [true, 11_000] }),
    ],
    expected: { questionIds: ['q1', 'q2', 'q3'], startedAt: 0, finishedAt: 1000, durationMs: 6000 },
  },
  {
    name: 'a source with inverted dates is ignored for the dates but its questions are kept',
    entries: [
      makeMergeEntry('a', 5000, 1000, { q1: [true, 500] }),
      makeMergeEntry('b', 6000, 8000, { q2: [true, 7000] }),
      makeMergeEntry('c', 10_000, 12_000, { q3: [true, 11_000] }),
    ],
    expected: { questionIds: ['q1', 'q2', 'q3'], startedAt: 6000, finishedAt: 8000, durationMs: 4000 },
  },
  {
    name: 'a source with a NaN finish never beats a valid source on an answeredAt tie, whatever the input order',
    entries: [
      makeMergeEntry('a', 0, 1000, { q1: [true, 500] }),
      makeMergeEntry('x', 0, Number.NaN, { q1: [false, 500] }),
      makeMergeEntry('b', 5000, 7000, { q2: [true, 6000] }),
    ],
    expected: {
      questionIds: ['q1', 'q2'],
      answers: { q1: { selected: ['A'], correct: true, answeredAt: 500 } },
    },
  },
  {
    name: 'a source with inverted dates still contributes its stored durationMs',
    entries: [
      { ...makeMergeEntry('a', 5000, 1000, { q1: [true, 500] }), durationMs: 7000 },
      makeMergeEntry('b', 6000, 8000, { q2: [true, 7000] }),
      makeMergeEntry('c', 10_000, 12_000, { q3: [true, 11_000] }),
    ],
    expected: { startedAt: 6000, finishedAt: 8000, durationMs: 11_000 },
  },
  {
    name: 'a source that already has durationMs contributes it instead of its span',
    entries: [
      { ...makeMergeEntry('a', 0, 1000, { q1: [true, 500] }), durationMs: 9000 },
      makeMergeEntry('b', 5000, 7000, { q2: [true, 6000] }),
    ],
    expected: { startedAt: 0, finishedAt: 1000, durationMs: 11_000 },
  },
]

export const invalidMergeCases: { name: string; entries: QuizHistoryEntry[] }[] = [
  {
    name: 'only one of two sources has valid dates',
    entries: [
      makeMergeEntry('a', 5000, 1000, { q1: [true, 500] }),
      makeMergeEntry('b', 6000, 8000, { q2: [true, 7000] }),
    ],
  },
  {
    name: 'a stored duration makes the total negative',
    entries: [
      { ...makeMergeEntry('a', 0, 1000, { q1: [true, 500] }), durationMs: -5000 },
      makeMergeEntry('b', 5000, 7000, { q2: [true, 6000] }),
    ],
  },
  {
    name: 'a stored duration is not an integer',
    entries: [
      { ...makeMergeEntry('a', 0, 1000, { q1: [true, 500] }), durationMs: 1.5 },
      makeMergeEntry('b', 5000, 7000, { q2: [true, 6000] }),
    ],
  },
  {
    name: 'no source has valid dates',
    entries: [
      makeMergeEntry('a', 5000, 1000, { q1: [true, 500] }),
      makeMergeEntry('b', Number.NaN, 8000, { q2: [true, 7000] }),
    ],
  },
]

export const overlapCases: { name: string; entries: QuizHistoryEntry[]; expected: number }[] = [
  {
    name: 'a single entry has no overlap',
    entries: [makeMergeEntry('a', 0, 1000, { q1: [true, 500], q2: [true, 600] })],
    expected: 0,
  },
  {
    name: 'disjoint entries have no overlap',
    entries: [makeMergeEntry('a', 0, 1000, { q1: [true, 500] }), makeMergeEntry('b', 2000, 3000, { q2: [true, 2500] })],
    expected: 0,
  },
  {
    name: 'one shared question counts once',
    entries: [
      makeMergeEntry('a', 0, 1000, { q1: [true, 500] }),
      makeMergeEntry('b', 2000, 3000, { q1: [true, 2500], q2: [true, 2600] }),
    ],
    expected: 1,
  },
  {
    name: 'a question in three entries counts once, alongside another shared question',
    entries: [
      makeMergeEntry('a', 0, 1000, { q1: [true, 500], q2: [true, 600] }),
      makeMergeEntry('b', 2000, 3000, { q1: [true, 2500], q2: [true, 2600] }),
      makeMergeEntry('c', 4000, 5000, { q1: [true, 4500], q3: [true, 4600] }),
    ],
    expected: 2,
  },
]
