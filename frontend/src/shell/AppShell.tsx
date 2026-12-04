import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Outlet, useLocation } from "@tanstack/react-router";
import { useLinked } from "../user/UserContext";
import { useDisposable } from "../useDisposable";
import { createRecallView, type RecallViewStore } from "../recall/recallView";
import { SessionScreen } from "../session/SessionScreen";
import { DESKTOP_QUERY, PHONE_QUERY } from "../tokens";
import { focusPageTitle } from "./focusPageTitle";
import { IconRail } from "./IconRail";
import { PhoneTabBar, PhoneTopBar } from "./PhoneBars";
import { PhoneDockSlotContext, useHeightProperty } from "./PhoneDockSlot";
import { RecallViewContext } from "./RecallViewContext";
import { Sidebar } from "./Sidebar";
import { useMediaQuery } from "./useMediaQuery";
import styles from "./AppShell.module.css";

/** The pages that take the wider pane (`--size-pane-wide`). */
const WIDE_PAGES = new Set(["/openings", "/settings"]);

/**
 * The rebuilt pages, whose pane takes --color-page; the rest stay on the old
 * dark body until they are rebuilt.
 */
const REBUILT_PAGES = new Set(["/", "/openings", "/settings"]);

/**
 * The navigation around every page of a linked User: the sidebar on desktop,
 * the icon rail at mid-width, the top bar and bottom tabs on phone. It owns
 * the recall view, whose Studies the navigation lists and whose Study filter
 * it sets; the pages mount in its main pane.
 */
export function AppShell() {
  const { backend, syncClient } = useLinked();
  const recallView = useDisposable(
    () => createRecallView({ backend, syncClient }),
    [backend, syncClient],
  );
  const phone = useMediaQuery(PHONE_QUERY);
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const { pathname } = useLocation();
  const [shell, setShell] = useState<HTMLDivElement | null>(null);
  const [bottom, setBottom] = useState<HTMLDivElement | null>(null);
  const [dockSlot, setDockSlot] = useState<HTMLDivElement | null>(null);
  // The main pane's bottom padding makes room for the dock and the tabs
  useHeightProperty(bottom, shell, "--shell-bottom");
  const practising = usePractising(recallView, shell);

  return (
    <RecallViewContext.Provider value={recallView}>
      {practising && recallView && <SessionScreen recallView={recallView} />}
      <div
        ref={setShell}
        className={`${styles.shell} ${phone ? styles.phone : ""} ${practising ? styles.away : ""}`}
      >
        {phone ? <PhoneTopBar /> : desktop ? <Sidebar /> : <IconRail />}
        <main
          className={`${styles.main} ${REBUILT_PAGES.has(pathname) ? styles.rebuilt : ""}`}
          tabIndex={-1}
        >
          <div
            className={`${styles.pane} ${WIDE_PAGES.has(pathname) ? styles.wide : ""}`}
          >
            <PhoneDockSlotContext.Provider value={phone ? dockSlot : null}>
              <Outlet />
            </PhoneDockSlotContext.Provider>
          </div>
        </main>
        {phone && (
          <div ref={setBottom} className={styles.bottom}>
            {/* A page's dock (the Recall view's) renders here, above the tabs */}
            <div ref={setDockSlot} />
            <PhoneTabBar />
          </div>
        )}
      </div>
    </RecallViewContext.Provider>
  );
}

const NO_STORE = () => () => {};

/**
 * Whether practice (a session or a drill) is on: the shell steps aside for
 * the full-screen session. Focus returns to what started it when it ends.
 */
function usePractising(
  recallView: RecallViewStore | null,
  shell: HTMLElement | null,
): boolean {
  const practising = useSyncExternalStore(
    recallView?.subscribe ?? NO_STORE,
    () => Boolean(recallView?.getSnapshot().practice),
  );
  // The last element focused in the shell: the button that started practice
  const lastFocused = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!shell) return;
    const track = (event: FocusEvent) => {
      if (event.target instanceof HTMLElement)
        lastFocused.current = event.target;
    };
    shell.addEventListener("focusin", track);
    return () => shell.removeEventListener("focusin", track);
  }, [shell]);
  const wasPractising = useRef(false);
  useLayoutEffect(() => {
    if (wasPractising.current && !practising) {
      // The Practise button is gone during practice: then the page title
      const element = lastFocused.current;
      if (element?.isConnected) element.focus();
      else focusPageTitle();
    }
    wasPractising.current = practising;
  }, [practising]);
  return practising;
}
