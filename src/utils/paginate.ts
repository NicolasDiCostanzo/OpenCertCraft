const MAX_SLOTS = 7
const EDGE_ANCHOR = 4

export interface Page<T> {
  items: T[]
  page: number
  pageCount: number
}

export function paginate<T>(items: T[], page: number, pageSize: number | 'all'): Page<T> {
  if (pageSize === 'all') return { items, page: 1, pageCount: 1 }
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize))
  const current = Math.min(Math.max(page, 1), pageCount)
  return { items: items.slice((current - 1) * pageSize, current * pageSize), page: current, pageCount }
}

export function pageWindow(page: number, pageCount: number): (number | null)[] {
  const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
  if (pageCount <= MAX_SLOTS) return range(1, pageCount)
  if (page <= EDGE_ANCHOR) return [...range(1, 5), null, pageCount]
  if (page >= pageCount - EDGE_ANCHOR + 1) return [1, null, ...range(pageCount - 4, pageCount)]
  return [1, null, page - 1, page, page + 1, null, pageCount]
}
