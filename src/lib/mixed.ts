/** Shuffles each group and spreads it evenly through the row, so the groups
    end up mixed instead of one after the other. */
export function mixed<T>(...groups: T[][]): T[] {
  return groups
    .flatMap((group) =>
      group
        .map((item) => ({ item, at: Math.random() }))
        .sort((a, b) => a.at - b.at)
        .map(({ item }, i) => ({ item, at: (i + Math.random()) / group.length })),
    )
    .sort((a, b) => a.at - b.at)
    .map(({ item }) => item)
}
