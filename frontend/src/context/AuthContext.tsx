import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import {
  TokenRefused,
  type Backend,
  type LichessBackend,
  type LichessUser,
} from "../backend/backend";
import {
  createHttpBackend,
  createHttpLichessBackend,
} from "../backend/httpBackend";
import { errorMessage } from "../errorMessage";
import { useSampleAccount } from "./SampleAccountContext";

export type AuthContextValue = {
  /** Null until signed in to Lichess. */
  lichessBackend: LichessBackend | null;
  /** Null until signed in to Lichess, with a Chess.com username saved. */
  backend: Backend | null;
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

// Checks a Chess.com username before the Lichess sign-in, which needs no token
const signedOutLichessBackend = createHttpLichessBackend({
  lichessToken: null,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  // The sample mode is signed in as the sample account for good, and talks
  // only to its memory adapters: it has no Lichess token
  const sampleAccount = useSampleAccount();
  const [lichessToken, setLichessToken] = useState<string | null>(
    sampleAccount ? null : localStorage.getItem("lichess_token"),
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

  // Stable while the token and username are, so SyncProvider keeps its client
  const lichessBackend = useMemo(
    () =>
      sampleAccount?.lichessBackend ??
      (lichessToken ? createHttpLichessBackend({ lichessToken }) : null),
    [sampleAccount, lichessToken],
  );
  const backend = useMemo(() => {
    if (sampleAccount) return sampleAccount.backend;
    if (!lichessToken || !chessComUsername) return null;
    return createHttpBackend({ lichessToken, chessComUsername });
  }, [sampleAccount, lichessToken, chessComUsername]);

  // Signing out of the sample account would leave nothing to sign in to
  const handleLogout = useCallback(() => {
    if (sampleAccount) return;
    localStorage.removeItem("lichess_token");
    setLichessToken(null);
    setLichessUser(null);
  }, [sampleAccount]);

  useEffect(() => {
    if (!lichessBackend) return;
    // Set by the cleanup once the token changes, so an answer for the old
    // token neither sets its user nor signs the new one out
    let stale = false;
    lichessBackend.me().then(
      (user) => {
        if (!stale) setLichessUser(user);
      },
      (err: unknown) => {
        if (stale) return;
        if (err instanceof TokenRefused) handleLogout();
        else console.error("Failed to fetch Lichess user:", err);
      },
    );
    return () => {
      stale = true;
    };
  }, [lichessBackend, handleLogout]);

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
      await (lichessBackend ?? signedOutLichessBackend).validateChessCom(
        username,
      );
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

  const isConnected = Boolean(
    lichessBackend && lichessUser && chessComUsername,
  );

  const value: AuthContextValue = {
    lichessBackend,
    backend,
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
