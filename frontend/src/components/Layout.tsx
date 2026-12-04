import { useUser } from "../user/UserContext";
import { AppShell } from "../shell/AppShell";
import type { User, UserState } from "../user/user";
import LichessAuth from "./LichessAuth";

const TAGLINE = (
  <p style={{ textAlign: "center", marginBottom: "2rem", color: "#aaa" }}>
    Compare your Chess.com games against your Chessly repertoire (via Lichess
    Studies)
  </p>
);

export default function Layout() {
  const { user, state } = useUser();
  switch (state.status) {
    case "checking":
      return (
        <div className="app">
          <h1>♟️ Chess Opening Analyzer</h1>
          <div className="welcome-screen">
            <div className="welcome-card">
              <p className="loading">Checking your account…</p>
              {state.error && (
                <>
                  <div className="error">{state.error}</div>
                  <button onClick={state.retry}>Retry</button>
                </>
              )}
            </div>
          </div>
        </div>
      );
    case "signedOut":
    case "signedIn":
      return <Welcome user={user} state={state} />;
    case "linked":
      return <AppShell />;
  }
}

type WelcomeProps = {
  user: User;
  state: Extract<UserState, { status: "signedOut" | "signedIn" }>;
};

function Welcome({ user, state }: WelcomeProps) {
  return (
    <div className="app">
      <h1>♟️ Chess Opening Analyzer</h1>
      {TAGLINE}

      <div className="welcome-screen">
        <div className="welcome-card">
          <h2>Connect Your Accounts</h2>
          <p className="welcome-subtitle">
            To get started, connect both your Lichess and Chess.com accounts
          </p>

          <div className="connection-cards">
            <div
              className={`connection-card ${state.status === "signedIn" ? "connected" : ""}`}
            >
              <div className="connection-icon">
                <img
                  src="https://lichess1.org/assets/logo/lichess-white.svg"
                  alt="Lichess"
                />
              </div>
              <div className="connection-info">
                <h3>Lichess</h3>
                <p>For your opening repertoire studies</p>
                {state.status === "signedIn" ? (
                  <div className="connected-user">
                    <span className="checkmark">✓</span>
                    <span>
                      Connected as <strong>{state.lichessUser.username}</strong>
                    </span>
                    <button className="text-btn" onClick={user.signOut}>
                      Disconnect
                    </button>
                  </div>
                ) : (
                  <>
                    <LichessAuth
                      connecting={state.signingIn}
                      onConnect={() => void user.startSignIn()}
                    />
                    {state.reason && (
                      <div className="error">{state.reason}</div>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="connection-card">
              <div className="connection-icon chess-com">
                <span>♟</span>
              </div>
              <div className="connection-info">
                <h3>Chess.com</h3>
                <p>For your game history</p>
                {state.status === "signedIn" ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      // The form holds one input, named "username"
                      const field = e.currentTarget.elements.namedItem(
                        "username",
                      ) as HTMLInputElement;
                      const input = field.value.trim();
                      if (input) void user.linkChessCom(input);
                    }}
                  >
                    <div className="chess-com-input">
                      <input
                        type="text"
                        name="username"
                        aria-label="Chess.com username"
                        placeholder="Enter Chess.com username"
                      />
                      <button type="submit" disabled={state.linking}>
                        {state.linking ? "Checking..." : "Save"}
                      </button>
                    </div>
                    {state.linkError && (
                      <div className="error">{state.linkError}</div>
                    )}
                  </form>
                ) : (
                  <p className="rv-muted">Connect Lichess first</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
