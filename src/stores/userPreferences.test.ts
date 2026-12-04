import { createPinia, setActivePinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp, nextTick } from 'vue'
import { useUserPreferencesStore } from './userPreferences'

function createTestPinia() {
  const pinia = createPinia()
  pinia.use(piniaPluginPersistedstate)
  createApp({ render: () => null }).use(pinia)
  setActivePinia(pinia)
  return pinia
}

beforeEach(() => {
  localStorage.clear()
  createTestPinia()
})

describe('userPreferences store', () => {
  it('toggles between dark and light', () => {
    const store = useUserPreferencesStore()

    store.toggleTheme()
    expect(store.dark).toBe(false)

    store.toggleTheme()
    expect(store.dark).toBe(true)
  })

  it('restores the persisted theme into a fresh Pinia instance', async () => {
    useUserPreferencesStore().toggleTheme()
    expect(useUserPreferencesStore().dark).toBe(false)
    await nextTick()

    createTestPinia()

    expect(useUserPreferencesStore().dark).toBe(false)
  })

  it('defaults the history page size to 10', () => {
    expect(useUserPreferencesStore().historyPageSize).toBe(10)
  })

  it.each([5, 25, 50, 100, 'all'] as const)('restores the persisted history page size %s into a fresh Pinia instance', async (size) => {
    useUserPreferencesStore().setHistoryPageSize(size)
    await nextTick()

    createTestPinia()

    expect(useUserPreferencesStore().historyPageSize).toBe(size)
  })

  it('keeps the default page size when restoring preferences saved before it existed', () => {
    localStorage.setItem('userPreferences', JSON.stringify({ dark: false }))

    createTestPinia()

    expect(useUserPreferencesStore().dark).toBe(false)
    expect(useUserPreferencesStore().historyPageSize).toBe(10)
  })
})
