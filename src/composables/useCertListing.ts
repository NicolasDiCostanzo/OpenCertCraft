import { useQuizHistoryStore } from '../stores/quizHistory'
import { useUserFavoritesStore } from '../stores/userFavorites'
import { useUserProgressStore } from '../stores/userProgress'
import type { CertBundleMeta, CertFamilyGroup } from '../types'

export function useCertListing() {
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

  return { isListed, listedGroups }
}
