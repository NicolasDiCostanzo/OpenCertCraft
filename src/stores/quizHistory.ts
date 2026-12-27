import { defineStore } from 'pinia'
import 'pinia-plugin-persistedstate'
import type { HistoryExportFile, QuestionAnswer, QuizHistoryEntry } from '../types'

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
      new Set(state.entries.filter((e) => e.certCode === certCode).flatMap((e) => Object.keys(e.answers))),

    wrongIds: (state) => (certCode: string): Set<string> => {
      const latest = new Map<string, QuestionAnswer>()
      for (const entry of state.entries.filter((e) => e.certCode === certCode)) {
        for (const [questionId, answer] of Object.entries(entry.answers)) {
          if (answer.selected.length === 0) continue
          const current = latest.get(questionId)
          if (!current || answer.answeredAt >= current.answeredAt) latest.set(questionId, answer)
        }
      }
      return new Set([...latest].filter(([, answer]) => !answer.correct).map(([questionId]) => questionId))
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
