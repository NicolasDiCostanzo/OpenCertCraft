import { defineStore } from 'pinia'
import 'pinia-plugin-persistedstate'
import type { QuizDefaultsEntry, QuizFormState } from '../types'

export const useUserQuizDefaultsStore = defineStore('userQuizDefaults', {
  state: (): { byExamCode: Record<string, QuizDefaultsEntry> } => ({ byExamCode: {} }),

  actions: {
    save(examCode: string, form: QuizFormState) {
      const copy = JSON.parse(JSON.stringify(form)) as QuizFormState
      this.byExamCode[examCode] = { ...copy, updatedAt: Date.now() }
    },
    clear(examCode: string) {
      delete this.byExamCode[examCode]
    },
  },

  persist: true,
})
