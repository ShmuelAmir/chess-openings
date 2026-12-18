// The HTTP adapters of the backend seams. Every request the app makes to its
// backend server goes through `requester` here, which sends the Lichess token
// and the JSON body, and turns a failed response into an Error fit to show the
// user.
import { failedResponseMessage, type FailureWording } from "../apiError";
import { backendJson, hasStrings } from "../json";
import {
  AccountNotAllowed,
  TokenRefused,
  type Backend,
  type ChessComAccount,
  type DrillAttemptRecorded,
  type GameFilters,
  type LichessAuthStart,
  type LichessBackend,
  type NotRepertoireView,
  type OpeningDistribution,
  type OpeningDistributionFilters,
  type RecallGap,
  type RecallView,
  type SignIn,
  type SyncState,
} from "./backend";

type RequestOptions = {
  method?: "GET" | "POST" | "PUT";
  /** Sent as JSON. */
  body?: unknown;
} & FailureWording;

/**
 * `request<T>(path, options)`: `T` is what the API returns; nothing checks
 * it. Without a token, for the sign-in's calls, no Authorization header is
 * sent.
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
      if (response.status === 401) throw new TokenRefused(message);
      // The server's own 403: it mirrors Lichess refusing a token as a 401
      if (response.status === 403) throw new AccountNotAllowed(message);
      throw new Error(message);
    }
    return backendJson<T>(response);
  };
}

export function createHttpLichessBackend({
  lichessToken,
}: {
  lichessToken: string;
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

export function createHttpSignIn(): SignIn {
  const request = requester(null);
  return {
    start: async () => {
      const { auth_url, state } = await request<LichessAuthStart>(
        "/api/auth/lichess",
        { failure: "Could not start the Lichess sign-in" },
      );
      return { kind: "redirect", authUrl: auth_url, state };
    },
    exchange: async (code, state) => {
      // Lichess's own token JSON, passed on by the server: not the API contract
      const token = await request<unknown>(
        `/api/auth/callback?${new URLSearchParams({ code, state })}`,
        {
          method: "POST",
          failure: "Could not finish the Lichess sign-in",
          callsLichess: true,
        },
      );
      if (!hasStrings(token, "access_token")) {
        throw new Error("No Lichess token in the sign-in's answer");
      }
      return token.access_token;
    },
    redirect: (url) => {
      window.location.assign(url);
      return Promise.resolve();
    },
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
