// Reading JSON from outside the app. ts-reset types it as `unknown`
// (src/reset.d.ts), so each caller narrows it or says why it doesn't
// (CODING_STANDARDS.md, "unknown at every boundary").

/** Whether `value` is a JSON object, whose fields can then be checked. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Whether `value` is an object whose `keys` all hold strings. */
export function hasStrings<K extends string>(
  value: unknown,
  ...keys: K[]
): value is Record<K, string> {
  return isRecord(value) && keys.every((key) => typeof value[key] === "string");
}

/**
 * A successful response from the app's own backend server, as the type its
 * API promises.
 */
export async function backendJson<T>(response: Response): Promise<T> {
  // A cast, not a check: these shapes are the backend's API contract, which
  // its contract test pins (CODING_STANDARDS.md rule 4). Checking every field
  // again here would restate backend.ts as runtime code.
  return (await response.json()) as T;
}
