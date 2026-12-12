export function clampCount(value: number | 'all', max: number): number | 'all' {
  if (value === 'all' || max < 1) return 'all'
  return Math.max(1, Math.min(Math.floor(value) || 1, max))
}
