import {
  createContext,
  useContext,
  useEffect,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

/**
 * The phone's dock slot: an element just above the bottom tabs, inside the
 * shell's fixed bottom bar, so the main pane's bottom padding grows with it.
 * Null outside the phone layout.
 */
export const PhoneDockSlotContext = createContext<HTMLElement | null>(null);

/** Renders its children into the phone dock slot; nothing outside the phone layout. */
export function PhoneDockPortal({ children }: { children: ReactNode }) {
  const slot = useContext(PhoneDockSlotContext);
  return slot ? createPortal(children, slot) : null;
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
