const parse = (version: unknown): number[] | null =>
  typeof version === 'string' && /^\d{1,6}(\.\d{1,6}){0,3}$/.test(version) ? version.split('.').map(Number) : null;

/** Below, at or above zero, like a sort function. Null when either text is not a version. */
export function compareVersions(a: unknown, b: unknown): number | null {
  const [left, right] = [parse(a), parse(b)];
  if (!left || !right) return null;
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const difference = (left[i] ?? 0) - (right[i] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}
