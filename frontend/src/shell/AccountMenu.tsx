import { useId, useRef, useState } from "react";
import { useLinked, useUser } from "../user/UserContext";
import { Popover } from "../ui/Popover";
import { VisuallyHidden } from "../ui/VisuallyHidden";
import styles from "./AccountMenu.module.css";

export type AccountMenuProps = {
  /** Where the menu opens from the avatar. */
  placement: "up" | "right" | "down";
  /** The sidebar shows the Lichess username beside the avatar. */
  showName?: boolean;
};

const PLACEMENT_CLASS = {
  up: styles.up,
  right: styles.right,
  down: styles.down,
};

/** The avatar, opening the linked accounts: sign out, change Chess.com account. */
export function AccountMenu({ placement, showName = false }: AccountMenuProps) {
  const { user } = useUser();
  const { lichessUser, chessComUsername } = useLinked();
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const name = lichessUser.username;

  return (
    <div className={styles.wrap}>
      <button
        ref={anchor}
        type="button"
        className={[styles.trigger, showName && styles.withName]
          .filter(Boolean)
          .join(" ")}
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen(!open)}
      >
        <span className={styles.avatar} aria-hidden="true">
          {name.charAt(0).toUpperCase()}
        </span>
        <VisuallyHidden>Account: </VisuallyHidden>
        {showName ? (
          <span className={styles.name}>{name}</span>
        ) : (
          <VisuallyHidden>{name}</VisuallyHidden>
        )}
      </button>
      <Popover
        id={menuId}
        open={open}
        onClose={() => setOpen(false)}
        anchorRef={anchor}
        className={[styles.menu, PLACEMENT_CLASS[placement]].join(" ")}
      >
        <p className={styles.heading}>Linked accounts</p>
        <div className={styles.account}>
          <span className={styles.mark} aria-hidden="true">
            {name.charAt(0).toUpperCase()}
          </span>
          <span className={styles.details}>
            <span className={styles.accountName}>{name}</span>
            <span className={styles.accountKind}>Lichess</span>
          </span>
          <button
            type="button"
            className={styles.action}
            onClick={user.signOut}
          >
            Sign out
          </button>
        </div>
        <div className={styles.account}>
          <span
            className={`${styles.mark} ${styles.chesscom}`}
            aria-hidden="true"
          >
            ♟
          </span>
          <span className={styles.details}>
            <span className={styles.accountName}>{chessComUsername}</span>
            <span className={styles.accountKind}>Chess.com</span>
          </span>
          <button
            type="button"
            className={styles.action}
            aria-label={`Change Chess.com account (${chessComUsername})`}
            onClick={user.unlinkChessCom}
          >
            Change
          </button>
        </div>
      </Popover>
    </div>
  );
}
