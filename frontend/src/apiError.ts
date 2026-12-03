// The body and wording of a failed response from the backend server, for the
// Backend's HTTP adapter and the pages that call the server directly alike.

import { isRecord } from "./json";

/** One field FastAPI rejected as invalid. */
export type ValidationError = {
  /** Such as ["query", "date_range"]. */
  loc: (string | number)[];
  msg: string;
  type: string;
};

/**
 * `detail` is one entry per invalid field when FastAPI rejects a request as
 * invalid (422). Empty when a failed response's body wasn't JSON.
 */
export type ApiErrorBody = {
  detail?: string | ValidationError[];
};

export type FailureWording = {
  /** Said when the backend gives no reason. */
  failure: string;
  /** So a 429 means Lichess rate-limited it. */
  callsLichess?: boolean;
};

const LICHESS_RATE_LIMITED =
  "Lichess rate limit reached. Please wait a minute and try again.";

/**
 * Fit to show the user: the backend's reason, the invalid fields after the
 * call's own wording, or that wording alone.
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
