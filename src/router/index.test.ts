import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useQuizLoader } from '../composables/useQuizLoader'
import { useQuizSessionStore } from '../stores/quizSession'
import { useUserAccountStore } from '../stores/userAccount'
import type { Question } from '../types'
import { router } from './index'

let authConfigured = true
vi.mock('../config', () => ({
  awsConfig: { region: undefined, userPoolId: undefined, userPoolClientId: undefined, syncApiUrl: undefined },
  isAuthAvailable: () => authConfigured,
}))

const sessionQuestions: Question[] = [
  { id: 'q1', question: 'Q1?', options: ['A', 'B'], answers: 'A', topic: 'Security' },
]

describe('router', () => {
  beforeEach(async () => {
    setActivePinia(createPinia())
    authConfigured = true
    useUserAccountStore().accountMode = 'local'
    await router.push({ name: 'cert-selector' })
  })

  it('resolves / to the cert-selector home screen', async () => {
    await router.push('/')
    expect(router.currentRoute.value.name).toBe('welcome')
  })

  it('redirects / to the welcome screen while no account mode has been chosen', async () => {
    useUserAccountStore().accountMode = null
    await router.push('/welcome')
    await router.push('/')
    expect(router.currentRoute.value.name).toBe('welcome')
  })

  it('reaches the welcome screen directly', async () => {
    await router.push('/')
    expect(router.currentRoute.value.name).toBe('welcome')
  })

  it('lets /auth through when authentication is configured', async () => {
    authConfigured = true
    await router.push('/auth')
    expect(router.currentRoute.value.name).toBe('auth')
  })

  it('redirects /auth to the welcome screen when authentication is not configured', async () => {
    authConfigured = false
    await router.push('/auth')
    expect(router.currentRoute.value.name).toBe('welcome')
  })

  it('sends a returning signed-in user from / to the cert selector', async () => {
    const account = useUserAccountStore()
    account.accountMode = 'account'
    account.user = { userId: 'sub-1', email: 'dev@example.com' }

    await router.push('/welcome')
    await router.push('/')

    expect(router.currentRoute.value.name).toBe('cert-selector')
  })

  it('keeps a local-only user on the welcome screen', async () => {
    useUserAccountStore().accountMode = 'local'
    await router.push('/welcome')
    await router.push('/')
    expect(router.currentRoute.value.name).toBe('welcome')
  })

  it('lets a signed-in user leave the welcome screen explicitly', async () => {
    authConfigured = true
    const account = useUserAccountStore()
    account.accountMode = 'account'
    account.user = { userId: 'sub-1', email: 'dev@example.com' }
    await router.push('/auth')
    expect(router.currentRoute.value.name).toBe('auth')
  })

  it('lets navigation through for a built-in cert code', async () => {
    const { ensureCertLoaded, getCert } = useQuizLoader()
    await ensureCertLoaded('DVA-C02')
    expect(getCert('DVA-C02')).toBeDefined()

    await router.push('/certs/DVA-C02/configure')
    expect(router.currentRoute.value.name).toBe('quiz-configure')
    expect(router.currentRoute.value.params.certCode).toBe('DVA-C02')
  })

  it('redirects an unknown cert code back to the cert-selector home screen', async () => {
    await router.push('/certs/NOPE-01/quiz')
    expect(router.currentRoute.value.name).toBe('cert-selector')
  })

  it('does not interfere with routes that have no cert code', async () => {
    await router.push('/')
    expect(router.currentRoute.value.name).toBe('welcome')
  })

  it('redirects quiz-session to configure when no session is active', async () => {
    await router.push('/certs/DVA-C02/quiz')
    expect(router.currentRoute.value.name).toBe('quiz-configure')
    expect(router.currentRoute.value.params.certCode).toBe('DVA-C02')
  })

  it('redirects quiz-review to configure when no session is active', async () => {
    await router.push('/certs/DVA-C02/quiz/review')
    expect(router.currentRoute.value.name).toBe('quiz-configure')
    expect(router.currentRoute.value.params.certCode).toBe('DVA-C02')
  })

  it('redirects quiz-session to home when the cert code is not bundled', async () => {
    const session = useQuizSessionStore()
    session.startSession(
      'DVA-C02',
      { certCode: 'DVA-C02', mode: 'preparation', includeMatchMode: 'or', replayMode: 'all', count: 'all' },
      sessionQuestions,
      undefined,
    )

    await router.push('/certs/NOT-A-CERT/quiz')
    expect(router.currentRoute.value.name).toBe('cert-selector')
  })

  it('lets navigation through to quiz-session when a session matches the cert code', async () => {
    const session = useQuizSessionStore()
    session.startSession(
      'DVA-C02',
      { certCode: 'DVA-C02', mode: 'preparation', includeMatchMode: 'or', replayMode: 'all', count: 'all' },
      sessionQuestions,
      undefined,
    )

    await router.push('/certs/DVA-C02/quiz')
    expect(router.currentRoute.value.name).toBe('quiz-session')
    expect(router.currentRoute.value.params.certCode).toBe('DVA-C02')
  })

  it('sends an unknown path to the not-found screen', async () => {
    await router.push('/totally/unknown')
    expect(router.currentRoute.value.name).toBe('not-found')
  })

  it('does not let the not-found catch-all shadow the real routes', async () => {
    await router.push('/cert')
    expect(router.currentRoute.value.name).toBe('cert-selector')
  })

  it('redirects quiz-review to quiz-session when the active session has not finished yet', async () => {
    const session = useQuizSessionStore()
    session.startSession(
      'DVA-C02',
      { certCode: 'DVA-C02', mode: 'preparation', includeMatchMode: 'or', replayMode: 'all', count: 'all' },
      sessionQuestions,
      undefined,
    )

    await router.push('/certs/DVA-C02/quiz/review')
    expect(router.currentRoute.value.name).toBe('quiz-session')
    expect(router.currentRoute.value.params.certCode).toBe('DVA-C02')
  })
})
