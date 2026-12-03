import { useState, useEffect } from "react";
import { hasStrings } from "../json";
import type { LichessUser } from "../lichessUser";

/** Where to send the user to sign in, as `/api/auth/lichess` returns it. */
type LichessAuthStart = {
  auth_url: string;
  state: string;
};

/**
 * Lichess's OAuth token JSON, which `/api/auth/callback` passes on. Only the
 * field the app reads is listed; Lichess sends more.
 */
type LichessToken = {
  access_token: string;
};

const isAuthStart = (value: unknown): value is LichessAuthStart =>
  hasStrings(value, "auth_url", "state");
const isToken = (value: unknown): value is LichessToken =>
  hasStrings(value, "access_token");

type LichessAuthProps = {
  user: LichessUser | null;
  onLogin: (token: string) => void;
  onLogout: () => void;
};

/** Trade the OAuth callback's code for a Lichess token, and sign in with it. */
async function exchangeToken(
  code: string,
  state: string,
  onLogin: (token: string) => void,
) {
  const storedState = sessionStorage.getItem("lichess_oauth_state");

  if (state !== storedState) {
    console.error("State mismatch");
    return;
  }

  sessionStorage.removeItem("lichess_oauth_state");

  try {
    const response = await fetch(
      `/api/auth/callback?code=${code}&state=${state}`,
      { method: "POST" },
    );

    if (response.ok) {
      const data: unknown = await response.json();
      if (!isToken(data)) throw new Error("No access token in the response");
      onLogin(data.access_token);

      // Clean URL
      window.history.replaceState({}, "", "/");
    }
  } catch (err) {
    console.error("Token exchange failed:", err);
  }
}

function LichessAuth({ user, onLogin, onLogout }: LichessAuthProps) {
  const [loading, setLoading] = useState(false);

  // Handle OAuth callback
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const state = params.get("state");

    if (code && state) {
      void exchangeToken(code, state, onLogin);
    }
  }, [onLogin]);

  const startAuth = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/auth/lichess");
      const data: unknown = await response.json();
      if (!isAuthStart(data)) throw new Error("No sign-in URL in the response");

      // Store state for verification
      sessionStorage.setItem("lichess_oauth_state", data.state);

      // Redirect to Lichess
      window.location.href = data.auth_url;
    } catch (err) {
      console.error("Failed to start auth:", err);
      setLoading(false);
    }
  };

  if (user) {
    return (
      <div className="user-info">
        <span>
          ✓ Connected as <strong>{user.username}</strong>
        </span>
        <button className="secondary" onClick={onLogout}>
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <button onClick={startAuth} disabled={loading}>
      {loading ? "Connecting..." : "Connect with Lichess"}
    </button>
  );
}

export default LichessAuth;
