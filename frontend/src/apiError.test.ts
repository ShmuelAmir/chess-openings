import { describe, expect, it } from "vitest";
import { failedResponseMessage } from "./apiError";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

describe("failedResponseMessage", () => {
  it("names each field FastAPI rejected as invalid (422)", async () => {
    const response = json(422, {
      detail: [
        {
          loc: ["query", "date_range"],
          msg: "Input should be 'month', '3months', 'year' or 'all'",
          type: "enum",
        },
        {
          loc: ["query", "chess_com_username"],
          msg: "Field required",
          type: "missing",
        },
      ],
    });

    expect(
      await failedResponseMessage(response, {
        failure: "Could not load Recall Gaps",
      }),
    ).toBe(
      "Could not load Recall Gaps: date_range: Input should be 'month', '3months', 'year' or 'all'; chess_com_username: Field required",
    );
  });

  it("gives the backend's reason when it sends one as text", async () => {
    const response = json(404, { detail: "Chess.com user 'nobody' not found" });

    expect(
      await failedResponseMessage(response, {
        failure: "Could not verify 'nobody' on Chess.com",
      }),
    ).toBe("Chess.com user 'nobody' not found");
  });

  it("says the call's own wording for a 422 that names no field", async () => {
    const response = json(422, { detail: [] });

    expect(
      await failedResponseMessage(response, { failure: "Sync failed" }),
    ).toBe("Sync failed");
  });

  it("says the call's own wording when the body isn't JSON", async () => {
    const response = new Response("<h1>Bad Gateway</h1>", { status: 502 });

    expect(
      await failedResponseMessage(response, { failure: "Sync failed" }),
    ).toBe("Sync failed");
  });

  it("asks the user to wait when Lichess rate-limited the call", async () => {
    const response = json(429, { detail: "Too Many Requests" });

    expect(
      await failedResponseMessage(response, {
        failure: "Could not load your studies",
        callsLichess: true,
      }),
    ).toBe("Lichess rate limit reached. Please wait a minute and try again.");
  });

  it("gives the backend's reason for a 429 from a call that doesn't reach Lichess", async () => {
    const response = json(429, { detail: "Too Many Requests" });

    expect(
      await failedResponseMessage(response, { failure: "Sync failed" }),
    ).toBe("Too Many Requests");
  });
});
