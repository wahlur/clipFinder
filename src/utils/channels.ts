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
