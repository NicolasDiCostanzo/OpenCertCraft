import type { ExamInfo, Question, QuestionAnswer, QuizHistoryEntry } from '../types'
import { computeScore } from './scoring'

export class InvalidMergeSourcesError extends Error {
  constructor() {
    super('At least two entries with valid dates and a valid total duration are required to merge')
    this.name = 'InvalidMergeSourcesError'
  }
}

function hasValidDates({ startedAt, finishedAt }: QuizHistoryEntry): boolean {
  return Number.isFinite(startedAt) && Number.isFinite(finishedAt) && finishedAt >= startedAt
}

function finishKey({ finishedAt }: QuizHistoryEntry): number {
  return Number.isFinite(finishedAt) ? finishedAt : -Infinity
}

function durationOf(entry: QuizHistoryEntry): number {
  if (entry.durationMs !== undefined) return entry.durationMs
  return hasValidDates(entry) ? entry.finishedAt - entry.startedAt : 0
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
  const dated = entries.filter(hasValidDates)
  const durationMs = entries.reduce((sum, entry) => sum + durationOf(entry), 0)
  if (dated.length < 2 || !Number.isSafeInteger(durationMs) || durationMs < 0) throw new InvalidMergeSourcesError()

  const chronological = [...entries].sort((a, b) => Number(finishKey(a) > finishKey(b)) - Number(finishKey(a) < finishKey(b)))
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

  return {
    id,
    certCode: latest.certCode,
    mode: 'preparation',
    startedAt: Math.min(...dated.map((entry) => entry.startedAt)),
    finishedAt: Math.min(...dated.map((entry) => entry.finishedAt)),
    durationMs,
    questionIds,
    answers,
    flags: [...new Set(chronological.flatMap((entry) => entry.flags))],
    result: computeScore(questions.filter((q) => merged.has(q.id)), answers, exam),
  }
}
