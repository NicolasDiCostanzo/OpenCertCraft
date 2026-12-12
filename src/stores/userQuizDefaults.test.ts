import { createPinia, setActivePinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, nextTick, reactive } from 'vue'
import { groups, validForm } from '../utils/fixtures/quizDefaults.fixture'
import { useUserQuizDefaultsStore } from './userQuizDefaults'

function createTestPinia() {
  const pinia = createPinia()
  pinia.use(piniaPluginPersistedstate)
  createApp({ render: () => null }).use(pinia)
  setActivePinia(pinia)
  return pinia
}

const otherForm = { ...validForm, mode: 'exam' as const }

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(1_700_000_000_000)
  createTestPinia()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('userQuizDefaults store', () => {
  it('starts with no saved defaults', () => {
    expect(useUserQuizDefaultsStore().byExamCode).toEqual({})
  })

  it('saves the form under the exam code, stamped with the save time', () => {
    const store = useUserQuizDefaultsStore()

    store.save('FIX-001', validForm)

    expect(store.byExamCode['FIX-001']).toEqual({ ...validForm, updatedAt: 1_700_000_000_000 })
  })

  it('replaces the entry and bumps updatedAt when saved again', () => {
    const store = useUserQuizDefaultsStore()
    store.save('FIX-001', validForm)

    vi.setSystemTime(1_700_000_005_000)
    store.save('FIX-001', otherForm)

    expect(store.byExamCode['FIX-001']).toEqual({ ...otherForm, updatedAt: 1_700_000_005_000 })
  })

  it('keeps certifications independent', () => {
    const store = useUserQuizDefaultsStore()
    store.save('FIX-001', validForm)
    store.save('SECOND', otherForm)

    store.clear('FIX-001')

    expect(Object.keys(store.byExamCode)).toEqual(['SECOND'])
  })

  it('clears an unknown exam code without error', () => {
    const store = useUserQuizDefaultsStore()
    store.save('FIX-001', validForm)

    store.clear('UNKNOWN')

    expect(Object.keys(store.byExamCode)).toEqual(['FIX-001'])
  })

  it('stores a copy, so later edits of the live form do not change the saved entry', () => {
    const store = useUserQuizDefaultsStore()
    const liveForm = reactive({ ...validForm, includeGroups: groups({ concepts: ['encryption'] }) })

    store.save('FIX-001', liveForm)
    liveForm.includeGroups.concepts.values.push('api-design')
    liveForm.timerMinutes = 99

    expect(store.byExamCode['FIX-001'].includeGroups.concepts.values).toEqual(['encryption'])
    expect(store.byExamCode['FIX-001'].timerMinutes).toBe(45)
  })

  it('restores the saved defaults into a fresh Pinia instance', async () => {
    useUserQuizDefaultsStore().save('FIX-001', validForm)
    await nextTick()

    createTestPinia()

    expect(useUserQuizDefaultsStore().byExamCode['FIX-001']).toEqual({
      ...validForm,
      updatedAt: 1_700_000_000_000,
    })
  })
})
