import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { activeCert, retiredNamesake } from '../components/cert/fixtures/retiredCerts.fixture'
import { useUserFavoritesStore } from '../stores/userFavorites'
import { texts } from '../texts/en'
import { useCertListing } from './useCertListing'

vi.mock('./useQuizLoader', async () => {
  const { activeCert, retiredNamesake } = await import('../components/cert/fixtures/retiredCerts.fixture')
  return {
    useQuizLoader: () => ({
      groupedCerts: [{ familyId: 'f', label: 'Family', certs: [activeCert, retiredNamesake] }],
    }),
  }
})

const { name, code } = activeCert.exam

describe('useCertListing display name', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it.each([
    { when: 'both namesakes are listed', favorites: [retiredNamesake.exam.code], expected: texts.certNameWithCode(name, code) },
    { when: 'the namesake is not listed', favorites: [], expected: name },
  ])('is $expected when $when', ({ favorites, expected }) => {
    useUserFavoritesStore().certCodes = favorites

    expect(useCertListing().displayName(activeCert.exam)).toBe(expected)
  })
})
