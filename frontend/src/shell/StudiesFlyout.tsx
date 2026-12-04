import type { RefObject } from "react";
import { Popover } from "../ui/Popover";
import { focusPageTitle } from "./focusPageTitle";
import { StudiesNav } from "./StudiesNav";
import styles from "./StudiesFlyout.module.css";

export type StudiesFlyoutProps = {
  open: boolean;
  onClose: () => void;
  /** The rail's Recall button. */
  anchorRef: RefObject<HTMLButtonElement | null>;
};

/**
 * The Studies list beside the icon rail. Opens on the picked Study; Esc
 * closes it back to the Recall button; Tab past the last Study closes it and
 * goes on into the main pane; picking a Study closes it and focuses the
 * Recall view's title. It never traps focus.
 */
export function StudiesFlyout({
  open,
  onClose,
  anchorRef,
}: StudiesFlyoutProps) {
  return (
    <Popover
      open={open}
      onClose={onClose}
      anchorRef={anchorRef}
      className={styles.flyout}
    >
      <p className={styles.heading}>Studies</p>
      <StudiesNav
        onPicked={() => {
          onClose();
          focusPageTitle();
        }}
      />
    </Popover>
  );
}
