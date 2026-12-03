import {
  createContext,
  useCallback,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { failedResponseMessage } from "../apiError";
import { errorMessage } from "../errorMessage";
import { hasStrings } from "../json";
import type { LichessUser } from "../lichessUser";
import { useSampleAccount } from "./SampleAccountContext";

export type AuthContextValue = {
  lichessToken: string | null;
  lichessUser: LichessUser | null;
  chessComUsername: string;
  /** Signed in to Lichess, with a Chess.com username saved */
  isConnected: boolean;
  handleLogin: (token: string) => void;
  handleLogout: () => void;
  /** Resolves true once the username is verified on Chess.com and saved */
  handleChessComSave: (username: string) => Promise<boolean>;
  handleChessComClear: () => void;
  chessComError: string | null;
  validatingChessCom: boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // The sample mode is signed in as the sample account for good. Its token
  // is never sent: SyncProvider uses the sample account's own backend
  const sampleAccount = useSampleAccount();
  const [lichessToken, setLichessToken] = useState<string | null>(
    sampleAccount ? "sample" : localStorage.getItem("lichess_token"),
  );
  const [lichessUser, setLichessUser] = useState<LichessUser | null>(
    sampleAccount?.lichessUser ?? null,
  );
  const [chessComUsername, setChessComUsername] = useState(
    sampleAccount?.chessComUsername ??
      (localStorage.getItem("chess_com_username") || ""),
  );

  const [chessComError, setChessComError] = useState<string | null>(null);
  const [validatingChessCom, setValidatingChessCom] = useState(false);

  // Signing out of the sample account would leave nothing to sign in to
  const handleLogout = useCallback(() => {
    if (sampleAccount) return;
    localStorage.removeItem("lichess_token");
    setLichessToken(null);
    setLichessUser(null);
  }, [sampleAccount]);

  useEffect(() => {
    if (!lichessToken || sampleAccount) return;
    // Set by the cleanup once the token changes, so an answer for the old
    // token neither sets its user nor signs the new one out
    let stale = false;
    const fetchLichessUser = async () => {
      try {
        const response = await fetch("/api/lichess/me", {
          headers: { Authorization: `Bearer ${lichessToken}` },
        });
        if (stale) return;
        if (response.ok) {
          const user: unknown = await response.json();
          if (stale) return;
          if (!hasStrings(user, "id", "username")) {
            throw new Error("Lichess sent an account without id and username");
          }
          setLichessUser({ id: user.id, username: user.username });
        } else {
          handleLogout();
        }
      } catch (err) {
        console.error("Failed to fetch Lichess user:", err);
      }
    };
    void fetchLichessUser();
    return () => {
      stale = true;
    };
  }, [lichessToken, sampleAccount, handleLogout]);

  // Stable, so LichessAuth's OAuth callback effect runs once
  const handleLogin = useCallback((token: string) => {
    localStorage.setItem("lichess_token", token);
    setLichessToken(token);
  }, []);

  // Verify the account exists before storing it, so a typo (or an email
  // address) doesn't silently turn into an unsyncable account.
  const handleChessComSave = async (username: string) => {
    setChessComError(null);
    setValidatingChessCom(true);
    try {
      const response = await fetch(
        `/api/chess-com/validate/${encodeURIComponent(username)}`,
      );
      if (!response.ok) {
        setChessComError(
          await failedResponseMessage(response, {
            failure: `Could not verify '${username}' on Chess.com`,
          }),
        );
        return false;
      }
      localStorage.setItem("chess_com_username", username);
      setChessComUsername(username);
      return true;
    } catch (err) {
      setChessComError(errorMessage(err));
      return false;
    } finally {
      setValidatingChessCom(false);
    }
  };

  const handleChessComClear = () => {
    if (sampleAccount) return;
    localStorage.removeItem("chess_com_username");
    setChessComUsername("");
    setChessComError(null);
  };

  const isConnected = Boolean(lichessToken && lichessUser && chessComUsername);

  const value: AuthContextValue = {
    lichessToken,
    lichessUser,
    chessComUsername,
    isConnected,
    handleLogin,
    handleLogout,
    handleChessComSave,
    handleChessComClear,
    chessComError,
    validatingChessCom,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
