import type { Question, QuestionAnswer } from '../../types'

const question = (overrides: Partial<Question> = {}): Question => ({
  id: 'q1',
  question: 'Which service stores objects?',
  options: ['Option one', 'Option two, with a comma', 'Option three'],
  answers: 'B',
  topic: 'Storage',
  ...overrides,
})

const answer = (selected: string[], correct: boolean): QuestionAnswer => ({
  selected,
  correct,
  answeredAt: 0,
})

export const singleQuestion = question()
export const multiQuestion = question({ answers: ['A', 'C'] })

export const wrongSingle = answer(['A'], false)
export const wrongMulti = answer(['A', 'B'], false)
export const correctSingle = answer(['B'], true)
export const emptySelection = answer([], false)
