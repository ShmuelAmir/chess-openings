import { Outlet, useLocation } from "@tanstack/react-router";
import { useLinked } from "../user/UserContext";
import { useDisposable } from "../useDisposable";
import { createRecallView } from "../recall/recallView";
import { DESKTOP_QUERY, PHONE_QUERY } from "../tokens";
import { IconRail } from "./IconRail";
import { PhoneTabBar, PhoneTopBar } from "./PhoneBars";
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
const REBUILT_PAGES = new Set(["/openings", "/settings"]);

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

  return (
    <RecallViewContext.Provider value={recallView}>
      <div className={`${styles.shell} ${phone ? styles.phone : ""}`}>
        {phone ? <PhoneTopBar /> : desktop ? <Sidebar /> : <IconRail />}
        <main
          className={`${styles.main} ${REBUILT_PAGES.has(pathname) ? styles.rebuilt : ""}`}
          tabIndex={-1}
        >
          <div
            className={`${styles.pane} ${WIDE_PAGES.has(pathname) ? styles.wide : ""}`}
          >
            <Outlet />
          </div>
        </main>
        {phone && <PhoneTabBar />}
      </div>
    </RecallViewContext.Provider>
  );
}
