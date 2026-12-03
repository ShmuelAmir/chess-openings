// The HTTP adapters of both seams. Every request the app makes to its backend
// server goes through `requester` here, which sends the Lichess token and the
// JSON body, and turns a failed response into an Error fit to show the user.
// The OAuth calls in `LichessAuth` are the one exception for now.
import { failedResponseMessage, type FailureWording } from "../apiError";
import { backendJson, hasStrings } from "../json";
import {
  TokenRefused,
  type Backend,
  type ChessComAccount,
  type DrillAttemptRecorded,
  type GameFilters,
  type LichessBackend,
  type NotRepertoireView,
  type OpeningDistribution,
  type OpeningDistributionFilters,
  type RecallGap,
  type RecallView,
  type SyncState,
} from "./backend";

type RequestOptions = {
  method?: "GET" | "POST" | "PUT";
  /** Sent as JSON. */
  body?: unknown;
} & FailureWording;

/**
 * `request<T>(path, options)`: `T` is what the API returns; nothing checks
 * it. Without a token no Authorization header is sent, which only the
 * Chess.com username check accepts.
 */
function requester(lichessToken: string | null) {
  return async function request<T>(
    path: string,
    { method = "GET", body, ...wording }: RequestOptions,
  ): Promise<T> {
    const headers: Record<string, string> = {};
    if (lichessToken) headers.Authorization = `Bearer ${lichessToken}`;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const response = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
      const message = await failedResponseMessage(response, wording);
      throw response.status === 401
        ? new TokenRefused(message)
        : new Error(message);
    }
    return backendJson<T>(response);
  };
}

/** `lichessToken` is null before sign-in, when only `validateChessCom` answers. */
export function createHttpLichessBackend({
  lichessToken,
}: {
  lichessToken: string | null;
}): LichessBackend {
  const request = requester(lichessToken);
  const studies = {
    failure: "Could not load your studies",
    callsLichess: true,
  };

  return {
    me: async () => {
      // Lichess's own JSON, passed on by the server: not the API contract
      const user = await request<unknown>("/api/lichess/me", {
        failure: "Could not read your Lichess account",
        callsLichess: true,
      });
      if (!hasStrings(user, "id", "username")) {
        throw new Error("Lichess sent an account without id and username");
      }
      return { id: user.id, username: user.username };
    },
    notRepertoire: async () =>
      (await request<NotRepertoireView>("/api/not-repertoire", studies))
        .studies,
    setNotRepertoire: async (excluded) =>
      (
        await request<NotRepertoireView>("/api/not-repertoire", {
          method: "PUT",
          body: { excluded },
          ...studies,
          failure: "Could not save your studies",
        })
      ).studies,
    validateChessCom: (username) =>
      request<ChessComAccount>(
        `/api/chess-com/validate/${encodeURIComponent(username)}`,
        { failure: `Could not verify '${username}' on Chess.com` },
      ),
  };
}

function openingDistributionParams(
  chessComUsername: string,
  filters: OpeningDistributionFilters,
) {
  const params = new URLSearchParams({
    chess_com_username: chessComUsername,
    from_year: String(filters.fromYear),
    from_month: String(filters.fromMonth),
    to_year: String(filters.toYear),
    to_month: String(filters.toMonth),
  });
  if (filters.fromTimestamp) {
    params.append("from_ts", String(filters.fromTimestamp));
  }
  if (filters.toTimestamp) {
    params.append("to_ts", String(filters.toTimestamp));
  }
  filters.timeClasses.forEach((tc) => params.append("time_classes", tc));
  if (filters.ratedOnly) params.append("rated", "true");
  if (filters.colorFilter !== "both") {
    params.append("color", filters.colorFilter);
  }
  return params;
}

export function createHttpBackend({
  lichessToken,
  chessComUsername,
}: {
  lichessToken: string;
  chessComUsername: string;
}): Backend {
  const request = requester(lichessToken);

  const syncPath = `/api/sync?${new URLSearchParams({ chess_com_username: chessComUsername })}`;

  function filterParams(filters: GameFilters) {
    const params = new URLSearchParams({
      chess_com_username: chessComUsername,
      date_range: filters.dateRange,
      rated_only: String(filters.ratedOnly),
    });
    filters.timeClasses.forEach((tc) => params.append("time_classes", tc));
    filters.studies.forEach((id) => params.append("studies", id));
    return params;
  }

  return {
    readSyncState: () =>
      request<SyncState>(syncPath, { failure: "Sync failed" }),
    startSync: () =>
      request<SyncState>(syncPath, { method: "POST", failure: "Sync failed" }),
    loadRecallView: (filters) =>
      request<RecallView>(`/api/recall-view?${filterParams(filters)}`, {
        failure: "Could not load Recall Gaps",
        callsLichess: true,
      }),
    loadPracticeQueue: async (filters) =>
      (
        await request<{ gaps: RecallGap[] }>(
          `/api/practice-session?${filterParams(filters)}`,
          { failure: "Could not load the practice session" },
        )
      ).gaps,
    recordDrillAttempt: (attempt) =>
      request<DrillAttemptRecorded>("/api/drill-attempts", {
        method: "POST",
        body: attempt,
        failure: "Could not save the attempt",
      }),
    loadOpeningDistribution: (filters) =>
      request<OpeningDistribution>(
        `/api/opening-stats?${openingDistributionParams(chessComUsername, filters)}`,
        { method: "POST", failure: "Failed to fetch opening statistics" },
      ),
  };
}
