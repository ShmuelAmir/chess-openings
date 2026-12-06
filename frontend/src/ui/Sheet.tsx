import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Icon } from "./Icon";
import { AUTOFOCUS } from "./Popover";
import styles from "./Sheet.module.css";

export type SheetProps = {
  open: boolean;
  /** Esc, the Close button, or a tap on the scrim. */
  onClose: () => void;
  title: string;
  children: ReactNode;
};

/**
 * A bottom sheet: a native `<dialog>` opened with `showModal()`, which traps
 * focus and hands it back to the opener on close. Opening focuses the element
 * inside carrying `data-autofocus`, else the first control.
 */
export function Sheet({ open, onClose, title, children }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLElement>(AUTOFOCUS)?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    // The scrim is the dialog's own box outside the sheet: a click that lands
    // on the dialog itself, not on its content, closes it. Esc is native.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      className={styles.sheet}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.body}>
        <div className={styles.head}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <button type="button" className={styles.close} onClick={onClose}>
            <Icon icon={X} size={20} />
            Close
          </button>
        </div>
        {open && children}
      </div>
    </dialog>
  );
}
