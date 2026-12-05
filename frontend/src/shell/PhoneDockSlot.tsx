import { createContext, useContext, useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * The phone's dock slot: an element just above the bottom tabs, inside the
 * shell's fixed bottom bar, so the main pane's bottom padding grows with it.
 * `slot` is null outside the phone layout (and until the element mounts),
 * which is a different thing from no provider at all.
 */
export type PhoneDockHold = { slot: HTMLElement | null };

export const PhoneDockSlotContext = createContext<PhoneDockHold | null>(null);

/**
 * Renders its children into the phone dock slot; nothing outside the phone
 * layout. Throws outside the shell.
 */
export function PhoneDockPortal({ children }: { children: ReactNode }) {
  const hold = useContext(PhoneDockSlotContext);
  if (!hold)
    throw new Error(
      "PhoneDockPortal must be used within a PhoneDockSlotContext",
    );
  return hold.slot ? createPortal(children, hold.slot) : null;
}

/**
 * The height of `element`, kept in the custom property `name` on `target`,
 * so CSS can make room for a fixed bar of any height.
 */
export function useHeightProperty(
  element: HTMLElement | null,
  target: HTMLElement | null,
  name: string,
) {
  useEffect(() => {
    if (!element || !target) return;
    const observer = new ResizeObserver(() =>
      target.style.setProperty(
        name,
        `${element.getBoundingClientRect().height}px`,
      ),
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      target.style.removeProperty(name);
    };
  }, [element, target, name]);
}
