export function normalizeSearch(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[ıİ]/g, 'i')
    .replace(/[şŞ]/g, 's')
    .replace(/[ğĞ]/g, 'g')
    .replace(/[çÇ]/g, 'c')
    .replace(/[öÖ]/g, 'o')
    .replace(/[üÜ]/g, 'u')
    .toLowerCase()
    .trim()
}

export function textMatchScore(query: string, fields: string[]): number {
  const needle = normalizeSearch(query)
  if (!needle) return 1

  let best = 0
  for (const field of fields) {
    const haystack = normalizeSearch(field)
    if (!haystack) continue
    if (haystack === needle) {
      best = Math.max(best, 100)
      continue
    }
    if (haystack.startsWith(needle)) {
      best = Math.max(best, 60)
      continue
    }
    const words = haystack.split(/[\s/·,()[\]_-]+/).filter(Boolean)
    if (words.some((word) => word.startsWith(needle))) {
      best = Math.max(best, 40)
      continue
    }
    if (haystack.includes(needle)) {
      best = Math.max(best, 20)
    }
  }
  return best
}

export function searchItems<T>(
  items: T[],
  query: string,
  getFields: (item: T) => string[]
): T[] {
  if (!normalizeSearch(query)) return items
  return items
    .map((item) => ({ item, score: textMatchScore(query, getFields(item)) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item)
}
