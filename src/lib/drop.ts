export interface DropList {
  id: string;
  itemIds: string[];
}

/**
 * Work out where a dragged item landed: which list, and which item it now sits
 * before (null for the end). `overId` is either an item or a whole list.
 */
export function dropTarget(
  lists: DropList[],
  activeId: string,
  overId: string,
): { listId: string; beforeId: string | null } | null {
  if (activeId === overId) return null;
  const list = lists.find((l) => l.id === overId || l.itemIds.includes(overId));
  if (!list) return null;
  const over = list.itemIds.indexOf(overId);
  if (over === -1) return { listId: list.id, beforeId: null };

  // Dragging downwards within a list places the item after the one under it.
  const from = list.itemIds.indexOf(activeId);
  const after = from !== -1 && from < over;
  const beforeId = after ? (list.itemIds[over + 1] ?? null) : overId;
  return { listId: list.id, beforeId };
}
