import { useQuizHistoryStore } from '../stores/quizHistory'
import { useUserFavoritesStore } from '../stores/userFavorites'
import { useUserProgressStore } from '../stores/userProgress'
import { texts } from '../texts/en'
import type { CertBundleMeta, CertFamilyGroup } from '../types'
import { useQuizLoader } from './useQuizLoader'

export function useCertListing() {
  const { groupedCerts } = useQuizLoader()
  const historyStore = useQuizHistoryStore()
  const progressStore = useUserProgressStore()
  const favoritesStore = useUserFavoritesStore()

  function isListed({ exam, retiredAfter }: CertBundleMeta): boolean {
    return (
      !retiredAfter ||
      favoritesStore.isFavorite(exam.code) ||
      historyStore.byCertCode(exam.code).length > 0 ||
      Object.keys(progressStore.byExamCode[exam.code] ?? {}).length > 0
    )
  }

  function listedGroups(groups: CertFamilyGroup[]): CertFamilyGroup[] {
    return groups
      .map((group) => ({ ...group, certs: group.certs.filter(isListed) }))
      .filter((group) => group.certs.length > 0)
  }

  function displayName({ name, code }: CertBundleMeta['exam']): string {
    const hasListedNamesake = groupedCerts
      .flatMap((group) => group.certs)
      .some((meta) => meta.exam.code !== code && meta.exam.name === name && isListed(meta))
    return hasListedNamesake ? texts.certNameWithCode(name, code) : name
  }

  return { isListed, listedGroups, displayName }
}
