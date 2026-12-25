import type { Question, QuizHistoryEntry, ReplaySets } from '../types'
import { isQuestionAnswerable } from './schemaValidator'

export function buildReplaySets(entry: QuizHistoryEntry, questions: Question[], flaggedIds: readonly string[]): ReplaySets {
  const answerable = new Map(questions.filter(isQuestionAnswerable).map((q) => [q.id, q]))
  const resolved = [...new Set(entry.questionIds)].flatMap((id) => answerable.get(id) ?? [])
  const flagged = new Set(flaggedIds)

  return {
    wrong: resolved.filter((q) => entry.answers[q.id]?.correct !== true),
    flagged: resolved.filter((q) => flagged.has(q.id)),
  }
}

export function unionReplaySets({ wrong, flagged }: ReplaySets): Question[] {
  return [...new Map([...wrong, ...flagged].map((q) => [q.id, q])).values()]
}
