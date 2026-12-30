import { defineStore } from 'pinia'
import 'pinia-plugin-persistedstate'
import type { HistoryPageSize } from '../types'

export const useUserPreferencesStore = defineStore('userPreferences', {
  state: (): { dark: boolean; historyPageSize: HistoryPageSize; dismissedRetirements: string[] } => ({
    dark: true,
    historyPageSize: 10,
    dismissedRetirements: [],
  }),

  getters: {
    isRetirementDismissed: (state) => (certCode: string, retiredAfter: string): boolean =>
      state.dismissedRetirements.includes(`${certCode}:${retiredAfter}`),
  },

  actions: {
    toggleTheme() {
      this.dark = !this.dark
    },
    setHistoryPageSize(size: HistoryPageSize) {
      this.historyPageSize = size
    },
    dismissRetirement(certCode: string, retiredAfter: string) {
      this.dismissedRetirements.push(`${certCode}:${retiredAfter}`)
    },
  },

  persist: true,
})
