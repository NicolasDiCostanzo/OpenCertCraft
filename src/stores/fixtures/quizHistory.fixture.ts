import type { QuizHistoryEntry } from '../../types'
import { makeMergeEntry } from '../../utils/fixtures/historyEntries.fixture'

const withEmptyAnswers = (entry: QuizHistoryEntry): QuizHistoryEntry => ({
  ...entry,
  answers: Object.fromEntries(
    Object.entries(entry.answers).map(([id, answer]) => [id, { ...answer, selected: [], correct: false }]),
  ),
})

export const wrongIdsCases: { name: string; entries: QuizHistoryEntry[]; expected: string[] }[] = [
  {
    name: 'holds a question whose latest answer across the certification quizzes is incorrect',
    entries: [
      makeMergeEntry('new', 2000, 3000, { q1: [false, 2500] }),
      makeMergeEntry('old', 0, 1000, { q1: [true, 500] }),
      { ...makeMergeEntry('other', 4000, 5000, { q9: [false, 4500] }), certCode: 'SAA-C03' },
    ],
    expected: ['q1'],
  },
  {
    name: 'drops a question whose latest answer is correct, whatever came before',
    entries: [
      makeMergeEntry('new', 4000, 5000, { q1: [true, 4500] }),
      makeMergeEntry('mid', 2000, 3000, { q1: [false, 2500] }),
      makeMergeEntry('old', 0, 1000, { q1: [false, 500] }),
    ],
    expected: [],
  },
  {
    name: 'holds a question whose latest answer was emptied, even if answered correctly before',
    entries: [
      makeMergeEntry('old', 0, 1000, { q1: [true, 500], q2: [false, 500] }),
      withEmptyAnswers(makeMergeEntry('new', 2000, 3000, { q1: [false, 2500], q2: [false, 2500] })),
    ],
    expected: ['q1', 'q2'],
  },
  {
    name: 'holds an unanswered question whose id names an inherited property',
    entries: [{ ...makeMergeEntry('new', 0, 1000, {}), questionIds: ['constructor', 'toString', '__proto__'] }],
    expected: ['constructor', 'toString', '__proto__'],
  },
  {
    name: 'holds a wrongly answered question whose id names an inherited property',
    entries: [makeMergeEntry('new', 0, 1000, Object.fromEntries(['constructor', 'toString'].map((id) => [id, [false, 500] as [boolean, number]])))],
    expected: ['constructor', 'toString'],
  },
  {
    name: 'holds a question asked in the latest quiz and never answered',
    entries: [
      makeMergeEntry('old', 0, 1000, { q1: [true, 500] }),
      { ...makeMergeEntry('new', 2000, 3000, {}), questionIds: ['q1', 'q2'] },
    ],
    expected: ['q1', 'q2'],
  },
]
