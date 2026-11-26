/** Lowercase and strip accents, so "cestina" finds "Čeština" and "espanol" finds "Español". */
export function foldForSearch(value: string): string {
  return value.normalize('NFD').replace(/\p{Mn}/gu, '').toLocaleLowerCase()
}

/** Ranks entries: native or English name starting with the query, then any word starting with it, then anywhere. */
export function filterLanguages<T extends { code: string; native: string; english: string; localized?: string }>(
  entries: readonly T[],
  query: string,
): T[] {
  const needle = foldForSearch(query.trim())
  if (!needle) {
    return [...entries]
  }
  const scored: Array<{ entry: T; score: number; index: number }> = []
  entries.forEach((entry, index) => {
    const names = [entry.native, entry.english, entry.localized ?? ''].map(foldForSearch)
    let score = -1
    if (names.some((name) => name.startsWith(needle)) || foldForSearch(entry.code) === needle) {
      score = 0
    } else if (names.some((name) => name.split(/[\s()-]+/).some((word) => word.startsWith(needle)))) {
      score = 1
    } else if (names.some((name) => name.includes(needle))) {
      score = 2
    }
    if (score >= 0) {
      scored.push({ entry, score, index })
    }
  })
  // oxlint-disable-next-line unicorn/no-array-sort -- sorts a local array; the TS lib target predates toSorted
  return scored.sort((a, b) => a.score - b.score || a.index - b.index).map((item) => item.entry)
}
