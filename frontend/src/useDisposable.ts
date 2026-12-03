import { useLayoutEffect, useState, type DependencyList } from "react";

/**
 * Keeps one object from `create` while `deps` stay the same, and disposes of
 * it when they change or the component unmounts. Null until the object is
 * made, and whenever `create` returns null.
 *
 * Made before the first paint, so a page that waits on it never shows empty.
 */
export function useDisposable<T extends { dispose: () => void }>(
  create: () => T | null,
  deps: DependencyList,
): T | null {
  const [value, setValue] = useState<T | null>(null);

  // `deps` are the caller's, checked at each call site instead (additionalHooks
  // in .oxlintrc.json)
  /* oxlint-disable react/exhaustive-deps */
  useLayoutEffect(() => {
    const created = create();
    if (!created) return;
    // Made in the effect, not during render: StrictMode runs effects twice,
    // so only an object made here is disposed of by the cleanup that pairs
    // with it. One made during render would outlive its first cleanup.
    // oxlint-disable-next-line react/set-state-in-effect
    setValue(created);
    return () => {
      created.dispose();
      setValue(null);
    };
  }, deps);
  /* oxlint-enable react/exhaustive-deps */

  return value;
}
