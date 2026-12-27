import type { QuestionAnswer, QuizHistoryEntry } from '../types'

export function latestAnswers(entries: readonly QuizHistoryEntry[]): Record<string, QuestionAnswer> {
  const latest: Record<string, QuestionAnswer> = {}
  for (const entry of entries) {
    for (const questionId of entry.questionIds) {
      const answer = entry.answers[questionId] ?? { selected: [], correct: false, answeredAt: entry.finishedAt || 0 }
      const current = latest[questionId]
      if (!current || answer.answeredAt >= current.answeredAt) latest[questionId] = answer
    }
  }
  return latest
}
