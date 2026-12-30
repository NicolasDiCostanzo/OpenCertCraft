import { useQuizHistoryStore } from '../stores/quizHistory'
import { useUserFavoritesStore } from '../stores/userFavorites'
import { useUserProgressStore } from '../stores/userProgress'
import { texts } from '../texts/en'
import type { CertBundleMeta, CertFamilyGroup } from '../types'
import { shownCode } from '../utils/shownCode'
import { useQuizLoader } from './useQuizLoader'

export function useCertListing() {
  const { groupedCerts } = useQuizLoader()
  const historyStore = useQuizHistoryStore()
  const progressStore = useUserProgressStore()
  const favoritesStore = useUserFavoritesStore()

  const certMetas = () => groupedCerts.flatMap((group) => group.certs)

  function codeLabel(code: string): string {
    return shownCode(certMetas(), code)
  }

  function hasProgress(code: string): boolean {
    return Object.keys(progressStore.byExamCode[code] ?? {}).length > 0
  }

  function hasQuizData(code: string): boolean {
    return historyStore.byCertCode(code).length > 0 || hasProgress(code)
  }

  function isListed({ exam, retiredAfter }: CertBundleMeta): boolean {
    return !retiredAfter || favoritesStore.isFavorite(exam.code) || hasQuizData(exam.code)
  }

  function listedGroups(groups: CertFamilyGroup[]): CertFamilyGroup[] {
    return groups
      .map((group) => ({ ...group, certs: group.certs.filter(isListed) }))
      .filter((group) => group.certs.length > 0)
  }

  function displayName({ name, code }: CertBundleMeta['exam'], viewedCode?: string): string {
    const hasListedNamesake = certMetas()
      .some(
        (meta) =>
          meta.exam.code !== code && meta.exam.name === name && (meta.exam.code === viewedCode || isListed(meta)),
      )
    return hasListedNamesake ? texts.certNameWithCode(name, codeLabel(code)) : name
  }

  return { codeLabel, hasProgress, hasQuizData, isListed, listedGroups, displayName }
}
