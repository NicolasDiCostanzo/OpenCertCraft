import { defineStore } from 'pinia'
import 'pinia-plugin-persistedstate'
import type { HistoryExportFile, QuestionAnswer, QuizHistoryEntry } from '../types'
import { latestAnswers } from '../utils/historyAnswers'

const EXPORT_FORMAT = 'quiz-history'
const EXPORT_VERSION = 1

export const useQuizHistoryStore = defineStore('quizHistory', {
  state: (): { entries: QuizHistoryEntry[] } => ({
    entries: [],
  }),

  getters: {
    byCertCode: (state) => (certCode: string): QuizHistoryEntry[] =>
      state.entries
        .filter((e) => e.certCode === certCode)
        .sort((a, b) => b.finishedAt - a.finishedAt),

    allTimeCorrect: (state) => (certCode: string): number =>
      state.entries
        .filter((e) => e.certCode === certCode)
        .reduce((sum, e) => sum + e.result.timesCorrect, 0),

    allTimeAttempted: (state) => (certCode: string): number =>
      state.entries
        .filter((e) => e.certCode === certCode)
        .reduce((sum, e) => sum + e.result.totalAnswered, 0),

    answeredIds: (state) => (certCode: string): Set<string> =>
      new Set(state.entries.filter((e) => e.certCode === certCode).flatMap((e) => e.questionIds)),

    latestAnswers: (state) => (certCode: string): Record<string, QuestionAnswer> =>
      latestAnswers(state.entries.filter((e) => e.certCode === certCode)),

    wrongIds(): (certCode: string) => Set<string> {
      return (certCode) =>
        new Set(
          Object.entries(this.latestAnswers(certCode))
            .filter(([, answer]) => !answer.correct)
            .map(([questionId]) => questionId),
        )
    },
  },

  actions: {
    record(entry: QuizHistoryEntry) {
      this.entries.push(entry)
    },

    deleteById(id: string) {
      const index = this.entries.findIndex((e) => e.id === id)
      if (index >= 0) this.entries.splice(index, 1)
    },

    replaceWithMerged(ids: string[], merged: QuizHistoryEntry) {
      this.entries = this.entries.filter((e) => !ids.includes(e.id))
      this.entries.push(merged)
    },

    resetByCertCode(certCode: string) {
      this.entries = this.entries.filter((e) => e.certCode !== certCode)
    },

    resetAll() {
      this.entries = []
    },

    replaceAll(next: QuizHistoryEntry[]) {
      this.entries = JSON.parse(JSON.stringify(next)) as QuizHistoryEntry[]
    },

    exportHistory(): HistoryExportFile {
      return {
        format: EXPORT_FORMAT,
        version: EXPORT_VERSION,
        exportedAt: new Date().toISOString(),
        entries: JSON.parse(JSON.stringify(this.entries)) as QuizHistoryEntry[],
      }
    },

    importHistory(file: HistoryExportFile) {
      if (file.format !== EXPORT_FORMAT || file.version !== EXPORT_VERSION) return
      const existingIds = new Set(this.entries.map((e) => e.id))
      for (const entry of file.entries) {
        if (!existingIds.has(entry.id)) {
          this.entries.push(entry)
          existingIds.add(entry.id)
        }
      }
    },
  },

  persist: true,
})
