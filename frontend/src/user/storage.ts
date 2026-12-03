/** Where the User keeps what outlives a page load: localStorage or sessionStorage in the app. */
export type KeyValueStorage = Pick<
  Storage,
  "getItem" | "setItem" | "removeItem"
>;

export type MemoryStorage = KeyValueStorage & {
  /** Every key and value held, to check in tests. */
  entries: () => Record<string, string>;
};

/** For tests and the sample mode, which keep nothing between page loads. */
export function createMemoryStorage(
  initial: Record<string, string> = {},
): MemoryStorage {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
    removeItem: (key) => {
      items.delete(key);
    },
    entries: () => Object.fromEntries(items),
  };
}
