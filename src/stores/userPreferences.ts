import { defineStore } from 'pinia'
import 'pinia-plugin-persistedstate'
import type { HistoryPageSize } from '../types'

export const useUserPreferencesStore = defineStore('userPreferences', {
  state: (): { dark: boolean; historyPageSize: HistoryPageSize } => ({
    dark: true,
    historyPageSize: 10,
  }),

  actions: {
    toggleTheme() {
      this.dark = !this.dark
    },
    setHistoryPageSize(size: HistoryPageSize) {
      this.historyPageSize = size
    },
  },

  persist: true,
})
