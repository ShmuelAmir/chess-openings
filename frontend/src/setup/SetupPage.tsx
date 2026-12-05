import { useEffect, useId, useRef, type FormEvent } from "react";
import { Logo } from "../shell/Logo";
import { useMediaQuery } from "../shell/useMediaQuery";
import { PHONE_QUERY } from "../tokens";
import { Button } from "../ui/Button";
import { useSync, useUser } from "../user/UserContext";
import type { UserState } from "../user/user";
import { HeroBoard } from "./HeroBoard";
import { SetupSteps } from "./SetupSteps";
import { SyncProgress } from "./SyncProgress";
import { studiesFound } from "./setupState";
import { useOwnedStudies } from "./useOwnedStudies";
import styles from "./SetupPage.module.css";

/**
 * First run: the whole screen, with no navigation, until the first Sync ends.
 * Sign in with Lichess → link Chess.com → the first Sync, on one page, which
 * the layout swaps for the shell once that Sync is over. Phone: the steps
 * alone, with no board.
 */
export function SetupPage() {
  const { state } = useUser();
  const phone = useMediaQuery(PHONE_QUERY);
  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <div className={styles.copy}>
          <Logo withName />
          <h1 className={styles.title}>Find where you leave your Repertoire</h1>
          <p className={styles.intro}>
            Every game is checked for the first move that wasn't in your
            prepared lines. Each place you go wrong becomes a Recall Gap you can
            drill.
          </p>
          <Steps state={state} />
        </div>
        {!phone && <HeroBoard />}
      </main>
    </div>
  );
}

function Steps({ state }: { state: UserState }) {
  switch (state.status) {
    case "checking":
      return (
        <SetupSteps current={1} done={[null, null]}>
          {state.error ? (
            <div className={styles.row}>
              <p className={styles.error} role="alert">
                Couldn't check your Lichess sign-in: {state.error}
              </p>
              <Button variant="primary" onClick={state.retry}>
                Retry
              </Button>
            </div>
          ) : (
            <p className={styles.muted}>Checking your Lichess sign-in…</p>
          )}
        </SetupSteps>
      );
    case "signedOut":
      return (
        <SetupSteps current={1} done={[null, null]}>
          <SignIn signingIn={state.signingIn} reason={state.reason} />
        </SetupSteps>
      );
    case "signedIn":
      return (
        <SetupSteps
          current={2}
          done={[<SignedIn key="1" state={state} canSignOut />, null]}
        >
          <LinkChessCom linking={state.linking} linkError={state.linkError} />
        </SetupSteps>
      );
    case "linked":
      return (
        <SetupSteps
          current={3}
          done={[
            <SignedIn key="1" state={state} />,
            <>Linked: {state.chessComUsername} on Chess.com</>,
          ]}
        >
          <FirstSync />
        </SetupSteps>
      );
  }
}

function SignIn({
  signingIn,
  reason,
}: {
  signingIn: boolean;
  reason: string | null;
}) {
  const { user } = useUser();
  return (
    <>
      <Button
        variant="primary"
        size="lg"
        disabled={signingIn}
        onClick={() => void user.startSignIn()}
      >
        {signingIn ? "Connecting to Lichess…" : "Sign in with Lichess"}
      </Button>
      {reason && (
        <p className={styles.error} role="alert">
          {reason}
        </p>
      )}
    </>
  );
}

/** "Signed in as … · 4 Studies", once Lichess has listed them. */
function SignedIn({
  state,
  canSignOut = false,
}: {
  state: Extract<UserState, { status: "signedIn" | "linked" }>;
  canSignOut?: boolean;
}) {
  const { user } = useUser();
  const owned = useOwnedStudies(state.lichessBackend);
  return (
    <span className={styles.signedIn}>
      <span>
        Signed in as{" "}
        <strong className={styles.strong}>{state.lichessUser.username}</strong>
        {owned.status === "loaded" && <> · {studiesFound(owned.studies)}</>}
      </span>
      {canSignOut && (
        <Button variant="ghost" size="sm" onClick={user.signOut}>
          Sign out
        </Button>
      )}
    </span>
  );
}

function LinkChessCom({
  linking,
  linkError,
}: {
  linking: boolean;
  linkError: string | null;
}) {
  const { user } = useUser();
  const field = useRef<HTMLInputElement>(null);
  const errorId = useId();
  // Signing in lands here: the field is the step's one control
  useEffect(() => field.current?.focus(), []);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const username = field.current?.value.trim();
    if (username) void user.linkChessCom(username);
  };

  return (
    <form className={styles.form} onSubmit={submit}>
      <div className={styles.row}>
        <label className={styles.field}>
          <span className={styles.label}>Chess.com username</span>
          <input
            ref={field}
            className={styles.input}
            type="text"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            aria-invalid={linkError ? true : undefined}
            aria-describedby={linkError ? errorId : undefined}
          />
        </label>
        <Button
          type="submit"
          variant="primary"
          disabled={linking}
          className={styles.submit}
        >
          {linking ? "Checking…" : "Link and Sync"}
        </Button>
      </div>
      {linkError && (
        <p id={errorId} className={styles.error} role="alert">
          {linkError}
        </p>
      )}
    </form>
  );
}

function FirstSync() {
  const { syncStatus, syncError, startSync } = useSync();
  return (
    <>
      {syncStatus && <SyncProgress status={syncStatus} />}
      {syncError ? (
        <div className={styles.row}>
          <p className={styles.error} role="alert">
            Couldn't reach the Sync: {syncError}
          </p>
          <Button variant="primary" onClick={startSync}>
            Retry
          </Button>
        </div>
      ) : (
        <p className={styles.muted}>
          You can close this tab; the Sync keeps going.
        </p>
      )}
    </>
  );
}
