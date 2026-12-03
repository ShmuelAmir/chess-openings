import { useState, useEffect } from "react";
import { Outlet, Link, useLocation } from "@tanstack/react-router";
import { useSync, useUser, type LinkedUser } from "../user/UserContext";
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
      return <LinkedLayout user={user} linked={state} />;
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

type LinkedLayoutProps = {
  user: User;
  linked: LinkedUser;
};

function LinkedLayout({ user, linked }: LinkedLayoutProps) {
  const location = useLocation();
  const { lichessUser, chessComUsername } = linked;
  const { syncStatus, syncing, syncError, startSync } = useSync();

  const [showProfileMenu, setShowProfileMenu] = useState(false);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      // A click's target is always the element clicked
      const target = e.target as Element;
      if (showProfileMenu && !target.closest(".profile-menu-container")) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [showProfileMenu]);

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-left">
          <h1>♟️ Chess Opening Analyzer</h1>
          <nav className="header-nav">
            <Link
              to="/"
              className={`nav-link ${location.pathname === "/" ? "active" : ""}`}
            >
              Recall Gaps
            </Link>
            <Link
              to="/openings"
              className={`nav-link ${location.pathname === "/openings" ? "active" : ""}`}
            >
              Opening Distribution
            </Link>
            <Link
              to="/settings"
              className={`nav-link ${location.pathname === "/settings" ? "active" : ""}`}
            >
              Settings
            </Link>
          </nav>
        </div>

        <div className="profile-menu-container">
          <button
            className="profile-btn"
            onClick={(e) => {
              e.stopPropagation();
              setShowProfileMenu(!showProfileMenu);
            }}
          >
            <span className="avatar">
              {lichessUser.username.charAt(0).toUpperCase()}
            </span>
          </button>

          {showProfileMenu && (
            <div className="profile-dropdown">
              <div className="profile-dropdown-header">Connected Accounts</div>

              <div className="profile-account">
                <img
                  src="https://lichess1.org/assets/logo/lichess-white.svg"
                  alt="Lichess"
                  className="account-icon"
                />
                <div className="account-details">
                  <span className="account-name">{lichessUser.username}</span>
                  <span className="account-type">Lichess</span>
                </div>
                <button className="text-btn small" onClick={user.signOut}>
                  Disconnect
                </button>
              </div>

              <div className="profile-account">
                <span className="account-icon chess-com-icon">♟</span>
                <div className="account-details">
                  <span className="account-name">{chessComUsername}</span>
                  <span className="account-type">Chess.com</span>
                  {syncStatus && (
                    <span className="cache-info">
                      {syncStatus.cached_games.toLocaleString()} games
                      {syncStatus.last_synced_at && (
                        <>
                          {" "}
                          · last synced{" "}
                          {new Date(
                            syncStatus.last_synced_at * 1000,
                          ).toLocaleDateString()}
                        </>
                      )}
                    </span>
                  )}
                </div>
                <div className="account-actions">
                  <button
                    className="text-btn small"
                    onClick={user.unlinkChessCom}
                  >
                    Change
                  </button>
                  <button
                    className="text-btn small sync"
                    onClick={startSync}
                    disabled={syncing}
                  >
                    {syncing ? "Syncing..." : "Sync"}
                  </button>
                </div>
              </div>

              {syncError && (
                <div className="profile-sync-error">{syncError}</div>
              )}
            </div>
          )}
        </div>
      </header>

      <Outlet />
    </div>
  );
}
