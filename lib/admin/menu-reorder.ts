export function swapInOrderedIds(
  orderedIds: readonly string[],
  id: string,
  direction: "up" | "down",
): string[] | null {
  const index = orderedIds.indexOf(id);
  if (index === -1) return null;
  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= orderedIds.length) return null;
  const next = [...orderedIds];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** Assign contiguous sort_order values (1-based) for persistence. */
export function sortOrdersFromOrderedIds(orderedIds: readonly string[]) {
  return orderedIds.map((id, index) => ({
    id,
    sort_order: index + 1,
  }));
}

export function assertUniqueIds(ids: string[]) {
  const unique = new Set(ids);
  if (unique.size !== ids.length) {
    throw new Error("Duplicate ids in reorder list.");
  }
}