export const range = (from: number, to: number): number[] =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i)

const items25 = range(1, 25)

export const paginateCases = [
  { name: 'first page', items: items25, page: 1, pageSize: 10, expected: { items: range(1, 10), page: 1, pageCount: 3 } },
  { name: 'partial last page', items: items25, page: 3, pageSize: 10, expected: { items: range(21, 25), page: 3, pageCount: 3 } },
  { name: 'exact multiple has no empty trailing page', items: range(1, 20), page: 2, pageSize: 10, expected: { items: range(11, 20), page: 2, pageCount: 2 } },
  { name: 'all returns every item on a single page', items: items25, page: 2, pageSize: 'all' as const, expected: { items: items25, page: 1, pageCount: 1 } },
  { name: 'page above range is clamped to the last page', items: items25, page: 9, pageSize: 10, expected: { items: range(21, 25), page: 3, pageCount: 3 } },
  { name: 'page below range is clamped to the first page', items: items25, page: 0, pageSize: 10, expected: { items: range(1, 10), page: 1, pageCount: 3 } },
  { name: 'empty list has one empty page', items: [], page: 1, pageSize: 10, expected: { items: [], page: 1, pageCount: 1 } },
]

export const pageWindowCases = [
  { name: 'single page', page: 1, pageCount: 1, expected: [1] },
  { name: 'up to 7 pages shows them all', page: 4, pageCount: 7, expected: range(1, 7) },
  { name: 'first page of many', page: 1, pageCount: 50, expected: [1, 2, 3, 4, 5, null, 50] },
  { name: 'page 4 still anchors at the start', page: 4, pageCount: 50, expected: [1, 2, 3, 4, 5, null, 50] },
  { name: 'page 5 detaches from the start', page: 5, pageCount: 50, expected: [1, null, 4, 5, 6, null, 50] },
  { name: 'middle page', page: 25, pageCount: 50, expected: [1, null, 24, 25, 26, null, 50] },
  { name: 'page before the end anchor', page: 46, pageCount: 50, expected: [1, null, 45, 46, 47, null, 50] },
  { name: 'page 47 anchors at the end', page: 47, pageCount: 50, expected: [1, null, 46, 47, 48, 49, 50] },
  { name: 'last page of many', page: 50, pageCount: 50, expected: [1, null, 46, 47, 48, 49, 50] },
  { name: '8 pages, first page', page: 1, pageCount: 8, expected: [1, 2, 3, 4, 5, null, 8] },
  { name: '8 pages, page 5 switches to the end anchor', page: 5, pageCount: 8, expected: [1, null, 4, 5, 6, 7, 8] },
]
