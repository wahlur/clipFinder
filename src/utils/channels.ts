/**
 * Returns the next rendered channel slot after `currentIndex` that has no
 * value, or null when every later slot is filled. Only forward slots are
 * considered so Enter never jumps focus backwards in the form.
 */
export function findNextEmptyChannelIndex(
  channels: readonly string[],
  currentIndex: number,
): number | null {
  if (currentIndex < 0) return null;

  for (let index = currentIndex + 1; index < channels.length; index += 1) {
    if (channels[index].trim().length === 0) return index;
  }

  return null;
}

export type ChannelEnterAction =
  | { type: "focus"; index: number }
  | { type: "add" }
  | { type: "none" };

/**
 * Decides what Enter in a channel input should do. Existing empty slots take
 * priority. When none remain, a new slot is added for a non-empty entry as
 * long as the channel limit has not been reached.
 */
export function getChannelEnterAction(
  channels: readonly string[],
  currentIndex: number,
  canAdd: boolean,
): ChannelEnterAction {
  const nextIndex = findNextEmptyChannelIndex(channels, currentIndex);
  if (nextIndex !== null) return { type: "focus", index: nextIndex };

  const current = channels[currentIndex];
  if (canAdd && current !== undefined && current.trim().length > 0) {
    return { type: "add" };
  }

  return { type: "none" };
}
