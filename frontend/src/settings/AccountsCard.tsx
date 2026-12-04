import type { ReactNode } from "react";
import { useLinked, useUser } from "../user/UserContext";
import { Button } from "../ui/Button";
import { SettingsCard } from "./SettingsCard";
import styles from "./AccountsCard.module.css";

/**
 * The two linked accounts, each with its one action: sign out of Lichess, or
 * change the Chess.com account (back to the setup page's linking step).
 */
export function AccountsCard({ large = false }: { large?: boolean }) {
  const { user } = useUser();
  const { lichessUser, chessComUsername } = useLinked();
  const name = lichessUser.username;

  return (
    <SettingsCard title="Accounts" large={large}>
      <ul className={`${styles.accounts} ${large ? styles.large : ""}`}>
        <Account
          mark={name.charAt(0).toUpperCase()}
          kind="Lichess"
          name={name}
          note="Your Repertoire comes from the Studies you own here."
          action={
            <Button size="sm" onClick={user.signOut}>
              Sign out
            </Button>
          }
        />
        <Account
          mark="♟"
          markClass={styles.chesscom}
          kind="Chess.com"
          name={chessComUsername}
          note="Your games come from this account."
          action={
            <Button
              size="sm"
              aria-label={`Change Chess.com account (${chessComUsername})`}
              onClick={user.unlinkChessCom}
            >
              Change
            </Button>
          }
        />
      </ul>
    </SettingsCard>
  );
}

function Account({
  mark,
  markClass,
  kind,
  name,
  note,
  action,
}: {
  mark: string;
  markClass?: string;
  kind: string;
  name: string;
  note: string;
  action: ReactNode;
}) {
  return (
    <li className={styles.account}>
      <span className={`${styles.mark} ${markClass ?? ""}`} aria-hidden="true">
        {mark}
      </span>
      <span className={styles.details}>
        <span className={styles.kind}>{kind}</span>
        <span className={styles.name}>{name}</span>
        <span className={styles.note}>{note}</span>
      </span>
      {action}
    </li>
  );
}
