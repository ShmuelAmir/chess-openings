import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AccountNotAllowed,
  TokenRefused,
  type OpeningDistributionFilters,
} from "./backend";
import {
  createHttpBackend,
  createHttpLichessBackend,
  createHttpSignIn,
} from "./httpBackend";

/** The requests the adapters made, and the answer each got. */
let requests: Request[];
let answer: () => Response;

const json = (status: number, body: unknown) => () =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const lastRequest = () => {
  const request = requests.at(-1);
  if (!request) throw new Error("No request was made");
  return request;
};

const STUDIES = [
  { id: "s1", name: "Italian", opening_name: "Italian Game", excluded: false },
];

beforeEach(() => {
  requests = [];
  answer = json(200, {});
  // The adapters fetch by path alone
  vi.stubGlobal("fetch", (path: string, init?: RequestInit) => {
    requests.push(new Request(new URL(path, "http://app"), init));
    return Promise.resolve(answer());
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the HTTP LichessBackend", () => {
  const lichess = createHttpLichessBackend({ lichessToken: "tok" });

  it("sends the Lichess token as a Bearer header", async () => {
    answer = json(200, { studies: STUDIES });

    expect(await lichess.notRepertoire()).toEqual(STUDIES);
    expect(lastRequest().headers.get("Authorization")).toBe("Bearer tok");
    expect(new URL(lastRequest().url).pathname).toBe("/api/not-repertoire");
  });

  it("sends the not-repertoire Studies as a JSON body", async () => {
    answer = json(200, { studies: STUDIES });

    await lichess.setNotRepertoire(["s1", "s2"]);

    const request = lastRequest();
    expect(request.method).toBe("PUT");
    expect(request.headers.get("Content-Type")).toBe("application/json");
    expect(await request.json()).toEqual({ excluded: ["s1", "s2"] });
  });

  it("sends no body, and so no Content-Type, with a read", async () => {
    answer = json(200, { studies: [] });

    await lichess.notRepertoire();

    expect(lastRequest().headers.get("Content-Type")).toBeNull();
    expect(await lastRequest().text()).toBe("");
  });

  it("rejects with TokenRefused when Lichess refused the token (401)", async () => {
    answer = json(401, { detail: "Invalid Lichess token" });

    const refused = lichess.notRepertoire();

    await expect(refused).rejects.toBeInstanceOf(TokenRefused);
    await expect(refused).rejects.toThrow("Invalid Lichess token");
  });

  it("rejects with AccountNotAllowed, not TokenRefused, when the server won't let the account in (403)", async () => {
    answer = json(403, { detail: "This app is private." });

    const notAllowed = lichess.me();

    await expect(notAllowed).rejects.toBeInstanceOf(AccountNotAllowed);
    await expect(notAllowed).rejects.not.toBeInstanceOf(TokenRefused);
    await expect(notAllowed).rejects.toThrow("This app is private.");
  });

  it("asks the user to wait when Lichess rate-limited a call (429)", async () => {
    answer = json(429, { detail: "Too Many Requests" });

    const limited = lichess.notRepertoire();

    await expect(limited).rejects.not.toBeInstanceOf(TokenRefused);
    await expect(limited).rejects.toThrow(
      "Lichess rate limit reached. Please wait a minute and try again.",
    );
  });

  it("gives the server's reason why a Chess.com username was not found", async () => {
    answer = json(404, { detail: "Chess.com user 'nobody' not found" });

    await expect(lichess.validateChessCom("nobody")).rejects.toThrow(
      "Chess.com user 'nobody' not found",
    );
    expect(new URL(lastRequest().url).pathname).toBe(
      "/api/chess-com/validate/nobody",
    );
  });

  it("reads only the id and username of the Lichess account", async () => {
    answer = json(200, { id: "me", username: "Me", perfs: {} });

    expect(await lichess.me()).toEqual({ id: "me", username: "Me" });
  });
});

describe("the HTTP Backend", () => {
  const backend = createHttpBackend({
    lichessToken: "tok",
    chessComUsername: "player",
  });

  const filters: OpeningDistributionFilters = {
    fromYear: 2026,
    fromMonth: 9,
    toYear: 2026,
    toMonth: 10,
    fromTimestamp: 1_790_000_000,
    toTimestamp: null,
    timeClasses: ["rapid", "blitz"],
    colorFilter: "white",
    ratedOnly: true,
  };

  it("asks for the Opening Distribution under its Game Filters", async () => {
    answer = json(200, { total_games: 0 });

    await backend.loadOpeningDistribution(filters);

    const url = new URL(lastRequest().url);
    expect(lastRequest().method).toBe("POST");
    expect(lastRequest().headers.get("Authorization")).toBe("Bearer tok");
    expect(url.pathname).toBe("/api/opening-stats");
    expect(url.search).toBe(
      "?chess_com_username=player&from_year=2026&from_month=9&to_year=2026&to_month=10&from_ts=1790000000&time_classes=rapid&time_classes=blitz&rated=true&color=white",
    );
  });

  it("says the call's own wording when the server's gateway fails (502)", async () => {
    answer = () => new Response("<h1>Bad Gateway</h1>", { status: 502 });

    const failed = backend.readSyncState();

    await expect(failed).rejects.not.toBeInstanceOf(TokenRefused);
    await expect(failed).rejects.toThrow("Sync failed");
  });

  it("names each field the server rejected as invalid (422)", async () => {
    answer = json(422, {
      detail: [
        {
          loc: ["query", "from_month"],
          msg: "Input should be a valid integer",
          type: "int_parsing",
        },
      ],
    });

    await expect(backend.loadOpeningDistribution(filters)).rejects.toThrow(
      "Failed to fetch opening statistics: from_month: Input should be a valid integer",
    );
  });
});

describe("the HTTP sign-in", () => {
  const signIn = createHttpSignIn();

  it("starts at the server, which names the Lichess page and the state", async () => {
    answer = json(200, {
      auth_url: "https://lichess.org/oauth?x=1",
      state: "st",
    });

    expect(await signIn.start()).toEqual({
      kind: "redirect",
      authUrl: "https://lichess.org/oauth?x=1",
      state: "st",
    });
    expect(new URL(lastRequest().url).pathname).toBe("/api/auth/lichess");
    expect(lastRequest().headers.get("Authorization")).toBeNull();
  });

  it("says why a sign-in could not start", async () => {
    answer = () => new Response("", { status: 503 });

    await expect(signIn.start()).rejects.toThrow(
      "Could not start the Lichess sign-in",
    );
  });

  it("exchanges the callback's code and state, encoded, for the token", async () => {
    answer = json(200, { access_token: "tok", token_type: "Bearer" });

    expect(await signIn.exchange("a+b/c=", "s&t")).toBe("tok");
    const request = lastRequest();
    expect(request.method).toBe("POST");
    const url = new URL(request.url);
    expect(url.pathname).toBe("/api/auth/callback");
    expect(url.searchParams.get("code")).toBe("a+b/c=");
    expect(url.searchParams.get("state")).toBe("s&t");
  });

  it("rejects with the server's reason when the exchange fails", async () => {
    answer = json(400, { detail: "Invalid state parameter" });

    await expect(signIn.exchange("c", "s")).rejects.toThrow(
      "Invalid state parameter",
    );
  });

  it("rejects an exchange answered without a token", async () => {
    answer = json(200, { error: "invalid_grant" });

    await expect(signIn.exchange("c", "s")).rejects.toThrow(
      "No Lichess token in the sign-in's answer",
    );
  });
});
