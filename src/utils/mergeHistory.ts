import type { ExamInfo, Question, QuestionAnswer, QuizHistoryEntry } from '../types'
import { computeScore } from './scoring'

function durationOf({ startedAt, finishedAt }: QuizHistoryEntry): number {
  const valid = Number.isFinite(startedAt) && Number.isFinite(finishedAt) && finishedAt >= startedAt
  return valid ? finishedAt - startedAt : 0
}

export function countOverlappingQuestions(entries: QuizHistoryEntry[]): number {
  const occurrences = new Map<string, number>()
  for (const entry of entries) {
    for (const questionId of new Set(entry.questionIds)) {
      occurrences.set(questionId, (occurrences.get(questionId) ?? 0) + 1)
    }
  }
  return [...occurrences.values()].filter((count) => count > 1).length
}

export function mergeHistoryEntries(
  entries: QuizHistoryEntry[],
  questions: Question[],
  exam: ExamInfo,
  id: string,
): QuizHistoryEntry {
  const chronological = [...entries].sort((a, b) => a.finishedAt - b.finishedAt)
  const latest = chronological[chronological.length - 1]

  const answers: Record<string, QuestionAnswer> = {}
  for (const entry of chronological) {
    for (const [questionId, answer] of Object.entries(entry.answers)) {
      const current = answers[questionId]
      if (!current || answer.answeredAt >= current.answeredAt) answers[questionId] = answer
    }
  }

  const questionIds = [...new Set(chronological.flatMap((entry) => entry.questionIds))]
  const merged = new Set(questionIds)
  const totalDuration = chronological.reduce((sum, entry) => sum + durationOf(entry), 0)

  return {
    id,
    certCode: latest.certCode,
    mode: 'preparation',
    startedAt: latest.startedAt,
    finishedAt: latest.startedAt + totalDuration,
    questionIds,
    answers,
    flags: [...new Set(chronological.flatMap((entry) => entry.flags))],
    result: computeScore(questions.filter((q) => merged.has(q.id)), answers, exam),
  }
}
