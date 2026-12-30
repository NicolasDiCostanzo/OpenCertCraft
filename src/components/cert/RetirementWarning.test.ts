import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, type Component } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { links } from '../../config'
import type { CertBundleMeta } from '../../types'
import CertSelectorView from '../../views/CertSelectorView.vue'
import QuizDashboardView from '../../views/QuizDashboardView.vue'
import WelcomeView from '../../views/WelcomeView.vue'
import CertCard from './CertCard.vue'
import {
  activeCert,
  displayedActive,
  displayedRetired,
  retiredCert,
  userDataCases,
} from './fixtures/retiredCerts.fixture'

const catalog = vi.hoisted(() => ({ certs: [] as CertBundleMeta[] }))

vi.mock('../../composables/useAccount', () => ({
  useAccount: () => ({ pushLocalData: vi.fn(), pushLocalDataDebounced: vi.fn(), continueLocal: vi.fn() }),
}))

vi.mock('../../composables/useQuizLoader', () => ({
  useQuizLoader: () => ({
    groupedCerts: [{ familyId: 'f', label: 'Family', certs: catalog.certs }],
    getCert: (code: string) => ({
      version: 1,
      exam: catalog.certs.find((cert) => cert.exam.code === code)!.exam,
      themes: {},
      questions: [],
    }),
  }),
}))

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/', name: 'welcome', component: { template: '<div/>' } },
    { path: '/certs/:certCode', name: 'quiz-dashboard', component: { template: '<div/>' } },
  ],
})

const listScreens: { name: string; view: Component; props?: Record<string, string> }[] = [
  { name: 'home page', view: WelcomeView },
  { name: 'cert list', view: CertSelectorView },
]

const frameScreens = [
  listScreens[0]!,
  { name: 'retired cert dashboard', view: QuizDashboardView, props: { certCode: retiredCert.exam.code } },
]

const WARNING = '[data-testid="retirement-warning"]'
const CARD_WARNING = '[data-testid="card-retirement-warning"]'

function reload() {
  const pinia = createPinia()
  pinia.use(piniaPluginPersistedstate)
  createApp({ render: () => null }).use(pinia)
  setActivePinia(pinia)
}

function mountScreen({ view, props }: (typeof frameScreens)[number]) {
  return mount(view, { props, global: { plugins: [router] } })
}

function seedUserData() {
  userDataCases.find((userData) => userData.name === 'favorite')!.seed()
}

async function closeWarningOnHomePage() {
  const wrapper = mountScreen(listScreens[0]!)
  await wrapper.find(`${WARNING} button`).trigger('click')
  await flushPromises()
  return wrapper
}

describe('retirement warning', () => {
  beforeEach(() => {
    localStorage.clear()
    catalog.certs = [activeCert, retiredCert]
    reload()
  })

  it.each(frameScreens)('warns a user with data on the $name, with both certs, date and issue link', (screen) => {
    seedUserData()

    const warning = mountScreen(screen).find(WARNING)

    expect(warning.text()).toContain(retiredCert.exam.code)
    expect(warning.text()).toContain('30 June 2027')
    expect(warning.text()).toContain(activeCert.exam.code)
    expect(warning.find(`a[href="${links.newIssue}"]`).exists()).toBe(true)
  })

  it.each(listScreens)('does not warn a user without data on the $name', (screen) => {
    expect(mountScreen(screen).find(WARNING).exists()).toBe(false)
  })

  it('shows no frame on the cert list', () => {
    seedUserData()

    expect(mountScreen(listScreens[1]!).find(WARNING).exists()).toBe(false)
  })

  it('keeps a warning without close button in the retired cert card, also once the frame is closed', async () => {
    seedUserData()
    await closeWarningOnHomePage()

    const warning = mountScreen(listScreens[1]!).find(CARD_WARNING)

    expect(warning.text()).toContain('30 June 2027')
    expect(warning.text()).toContain(activeCert.exam.code)
    expect(warning.find('button').exists()).toBe(false)
  })

  it('stays closed on every screen, also after a reload', async () => {
    seedUserData()

    const wrapper = await closeWarningOnHomePage()

    expect(wrapper.find(WARNING).exists()).toBe(false)
    reload()
    for (const screen of frameScreens) {
      expect(mountScreen(screen).find(WARNING).exists(), screen.name).toBe(false)
    }
  })

  it('warns again when the removal date changes', async () => {
    seedUserData()
    await closeWarningOnHomePage()
    catalog.certs = [activeCert, { ...retiredCert, retiredAfter: '2027-12-31' }]
    reload()

    expect(mountScreen(listScreens[0]!).find(WARNING).exists()).toBe(true)
  })
})

const displayScreens: { name: string; read: () => string | Promise<string> }[] = [
  ...[...listScreens, frameScreens[1]!].map((screen) => ({ name: screen.name, read: () => mountScreen(screen).text() })),
  {
    name: 'favorite removal confirmation',
    read: async () => {
      const wrapper = mount(CertCard, { props: { cert: displayedRetired }, global: { plugins: [router] } })
      await wrapper.find('button.favorite-btn').trigger('click')
      const modal = wrapper.findComponent({ name: 'ConfirmModal' })
      const favoriteLabel = wrapper.find('button.favorite-btn').attributes('aria-label')
      return `${wrapper.text()} ${favoriteLabel} ${modal.props('message')}`
    },
  },
]

describe('display code', () => {
  beforeEach(() => {
    localStorage.clear()
    catalog.certs = [displayedActive, displayedRetired]
    reload()
    seedUserData()
  })

  it.each(displayScreens)('replaces the exam code on the $name', async ({ read }) => {
    const text = await read()

    for (const { exam, displayCode } of [displayedActive, displayedRetired]) {
      expect(text).toContain(displayCode)
      expect(text).not.toContain(exam.code)
    }
  })
})
