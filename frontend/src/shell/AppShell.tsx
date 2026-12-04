import { useState } from "react";
import { Outlet, useLocation } from "@tanstack/react-router";
import { useLinked } from "../user/UserContext";
import { useDisposable } from "../useDisposable";
import { createRecallView } from "../recall/recallView";
import { DESKTOP_QUERY, PHONE_QUERY } from "../tokens";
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
 * The rebuilt pages, which the main pane paints on --color-page. The others
 * still sit on index.css's old dark body; once every page is rebuilt, paint
 * .shell instead and drop this.
 */
const LIGHT_PAGES = new Set(["/"]);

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

  return (
    <RecallViewContext.Provider value={recallView}>
      <div
        ref={setShell}
        className={`${styles.shell} ${phone ? styles.phone : ""}`}
      >
        {phone ? <PhoneTopBar /> : desktop ? <Sidebar /> : <IconRail />}
        <main
          className={`${styles.main} ${LIGHT_PAGES.has(pathname) ? styles.light : ""}`}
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
