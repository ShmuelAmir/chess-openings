import {
  useEffect,
  useRef,
  type HTMLAttributes,
  type ReactNode,
  type RefObject,
} from "react";
import styles from "./Popover.module.css";

export type PopoverProps = HTMLAttributes<HTMLDivElement> & {
  open: boolean;
  /**
   * Called on Esc (focus goes back to the anchor first), on a click outside
   * the popover and its anchor, and when focus leaves both. The popover never
   * traps focus.
   */
  onClose: () => void;
  /** The button that opens it: Esc focuses it, and clicks on it are its own. */
  anchorRef: RefObject<HTMLElement | null>;
  children: ReactNode;
};

/** Opening focuses the element inside that carries `data-autofocus`, if any. */
export const AUTOFOCUS = "[data-autofocus]";

/**
 * A floating card: the Studies flyout, the account menu. Position it with
 * `className` against a `position: relative` ancestor. Place it in the DOM
 * where Tab should go after its last item.
 */
export function Popover({
  open,
  onClose,
  anchorRef,
  className,
  children,
  ...rest
}: PopoverProps) {
  const ref = useRef<HTMLDivElement>(null);
  // The latest onClose, so the listeners don't re-attach on every render
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    ref.current?.querySelector<HTMLElement>(AUTOFOCUS)?.focus();
    const inside = (node: EventTarget | null) =>
      node instanceof Node &&
      (ref.current?.contains(node) || anchorRef.current?.contains(node));
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      anchorRef.current?.focus();
      close.current();
    };
    const onPointer = (e: PointerEvent) => {
      if (!inside(e.target)) close.current();
    };
    const onFocus = (e: FocusEvent) => {
      if (!inside(e.target)) close.current();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("focusin", onFocus);
    };
  }, [open, anchorRef]);

  if (!open) return null;
  return (
    <div
      ref={ref}
      className={[styles.popover, className].filter(Boolean).join(" ")}
      {...rest}
    >
      {children}
    </div>
  );
}
