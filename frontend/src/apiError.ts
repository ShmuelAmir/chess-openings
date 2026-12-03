// The body and wording of a failed response from the backend server, for the
// Backend's HTTP adapter and the pages that call the server directly alike.

import { isRecord } from "./json";

/** One field FastAPI rejected as invalid: where it is, and why. */
export type ValidationError = {
  /** Where the field is, such as ["query", "date_range"]. */
  loc: (string | number)[];
  msg: string;
  type: string;
};

/**
 * A FastAPI error body: the reason as text, or, when FastAPI rejects a
 * request as invalid (422), one entry per invalid field. Empty when a failed
 * response's body wasn't JSON.
 */
export type ApiErrorBody = {
  detail?: string | ValidationError[];
};

/** What to say about a failed call. */
export type FailureWording = {
  /** The call's own wording, said when the backend gives no reason. */
  failure: string;
  /** The call reaches Lichess, so a 429 means Lichess rate-limited it. */
  callsLichess?: boolean;
};

const LICHESS_RATE_LIMITED =
  "Lichess rate limit reached. Please wait a minute and try again.";

/**
 * A failed response as a message fit to show the user: the backend's reason,
 * the invalid fields after the call's own wording, or that wording alone.
 */
export async function failedResponseMessage(
  response: Response,
  { failure, callsLichess = false }: FailureWording,
): Promise<string> {
  if (response.status === 429 && callsLichess) return LICHESS_RATE_LIMITED;
  const body: unknown = await response.json().catch(() => null);
  const detail = isRecord(body) ? body.detail : undefined;
  if (typeof detail === "string") return detail;
  const invalid = Array.isArray(detail) ? detail.filter(isValidationError) : [];
  if (!invalid.length) return failure;
  const fields = invalid
    .map(({ loc, msg }) => `${String(loc.at(-1))}: ${msg}`)
    .join("; ");
  return `${failure}: ${fields}`;
}

function isValidationError(value: unknown): value is ValidationError {
  if (!isRecord(value)) return false;
  const { loc, msg, type } = value;
  return (
    typeof msg === "string" &&
    typeof type === "string" &&
    Array.isArray(loc) &&
    loc.every((part) => typeof part === "string" || typeof part === "number")
  );
}
