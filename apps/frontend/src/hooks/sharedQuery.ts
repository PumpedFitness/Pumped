// One latest result per query across hook instances. Only use for queries
// whose entire input is captured by the table versions and explicit deps.
export function sharedQuery<T>() {
  let last: { keys: readonly unknown[]; result: T } | undefined;
  return (keys: readonly unknown[], read: () => T): T => {
    const cached = last;
    if (
      cached &&
      keys.length === cached.keys.length &&
      keys.every((key, index) => Object.is(key, cached.keys[index]))
    ) {
      return cached.result;
    }
    const result = read();
    last = { keys, result };
    return result;
  };
}
