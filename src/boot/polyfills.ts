// O WebKit do macOS 13 ainda não tem Object.groupBy, que o Mermaid usa.
type GroupBy = <K extends PropertyKey, T>(
  items: Iterable<T>,
  keyOf: (item: T, index: number) => K,
) => Partial<Record<K, T[]>>

const groupBy: GroupBy = (items, keyOf) => {
  const groups = Object.create(null)
  let index = 0
  for (const item of items) (groups[keyOf(item, index++)] ||= []).push(item)
  return groups
}

if (!Object.groupBy) Object.groupBy = groupBy
