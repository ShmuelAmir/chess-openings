import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { CalendarCheck, TriangleAlert } from "lucide-react";
import type { RecallGap } from "../backend/backend";
import { formatLine } from "../components/recall/format";
import { drillLine } from "../recall/drill";
import { gapName } from "../recall/GapList";
import type {
  RecallViewStore,
  ShownPractice,
  ShownSession,
} from "../recall/recallView";
import { pickedLabel } from "../shell/studyPicks";
import { useMediaQuery } from "../shell/useMediaQuery";
import { DESKTOP_QUERY, PHONE_QUERY } from "../tokens";
import { Board } from "../ui/Board";
import { Button } from "../ui/Button";
import { EmptyCard } from "../ui/EmptyCard";
import { Tray } from "../ui/Tray";
import { QueueChips, QueueColumn, QueueSkeleton } from "./Queue";
import { ResultsPage } from "./ResultsPage";
import { lineTail, strip as stripFor } from "./sessionText";
import { StatusStrip, StripActions, StripText } from "./StatusStrip";
import { useDrill } from "./useDrill";
import styles from "./SessionScreen.module.css";

type Layout = "phone" | "mid" | "desktop";

/** Up to three lines of the side column, in monospace. */
const STRIP_LINE_CHARS = 96;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/**
 * The Practice session, and drills on demand, full screen with no shell:
 * the queue (a column on desktop, chips at mid-width and on phone), the
 * board, the status strip (the prompt row and the verdict tray on phone),
 * and the results page.
 */
export function SessionScreen({ recallView }: { recallView: RecallViewStore }) {
  const snapshot = useSyncExternalStore(
    recallView.subscribe,
    recallView.getSnapshot,
  );
  const phone = useMediaQuery(PHONE_QUERY);
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const layout: Layout = phone ? "phone" : desktop ? "desktop" : "mid";
  const { practice } = snapshot;
  if (!practice) return null;

  const scope = pickedLabel(snapshot.filters, snapshot.view?.studies ?? []);
  const session = practice.kind === "session" ? practice : null;
  const position =
    practice.kind === "drill"
      ? ` · ${gapName(practice.gap)}`
      : session?.queue && session.gap
        ? ` · ${session.index + 1} of ${session.queue.length}`
        : "";
  const heading =
    practice.kind === "drill"
      ? practice.offSchedule
        ? "Drill off-schedule"
        : "Drill this gap"
      : `Practising: ${scope}`;

  if (practice.finished) {
    const results =
      practice.kind === "session"
        ? {
            eyebrow: "Practice session done",
            gaps: practice.queue ?? [],
            attempts: practice.attempts,
          }
        : {
            eyebrow: "Drill done",
            gaps: [practice.gap],
            attempts: practice.attempt
              ? { [practice.gap.position_key]: practice.attempt }
              : {},
          };
    return (
      <Screen
        layout={layout}
        label={practice.kind === "drill" ? heading : scope}
        position=""
        onStop={null}
      >
        <ResultsPage
          {...results}
          synced={snapshot.syncedDuringPractice}
          onBack={recallView.endPractice}
          phone={phone}
        />
      </Screen>
    );
  }

  const stop =
    practice.kind === "drill" ? recallView.endPractice : recallView.stop;
  return (
    <Screen layout={layout} label={heading} position={position} onStop={stop}>
      {session && !session.gap ? (
        <SessionState
          session={session}
          layout={layout}
          onRetry={recallView.retryQueue}
          onBack={recallView.endPractice}
        />
      ) : (
        <ActiveDrill
          key={practice.drillNumber}
          practice={practice}
          gap={
            session?.gap ?? (practice.kind === "drill" ? practice.gap : null)
          }
          layout={layout}
          recallView={recallView}
        />
      )}
    </Screen>
  );
}

function Screen({
  layout,
  label,
  position,
  onStop,
  children,
}: {
  layout: Layout;
  label: string;
  position: string;
  /** None on the results page. */
  onStop: (() => void) | null;
  children: ReactNode;
}) {
  return (
    <div className={`${styles.screen} ${styles[layout]}`}>
      <header className={styles.bar}>
        <span className={styles.barTitle}>
          {label}
          {position && <span className={styles.barPosition}>{position}</span>}
        </span>
        {onStop &&
          (layout === "phone" ? (
            <button type="button" className={styles.stopLink} onClick={onStop}>
              Stop
            </button>
          ) : (
            <Button variant="ghost" size="sm" onClick={onStop}>
              Stop
            </Button>
          ))}
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  );
}

/** Loading the queue, the queue failed, or nothing came back Due. */
function SessionState({
  session,
  layout,
  onRetry,
  onBack,
}: {
  session: ShownSession;
  layout: Layout;
  onRetry: () => void;
  onBack: () => void;
}) {
  if (session.error)
    return (
      <div className={styles.center}>
        <EmptyCard
          icon={TriangleAlert}
          tone="error"
          title="Couldn't load the Due gaps"
          headingLevel={2}
          actions={
            <>
              <Button variant="primary" onClick={onRetry}>
                Retry
              </Button>
              <Button onClick={onBack}>Back to Recall view</Button>
            </>
          }
        >
          {session.error}
        </EmptyCard>
      </div>
    );
  if (session.queue)
    return (
      <div className={styles.center}>
        <EmptyCard
          icon={CalendarCheck}
          title="No gap is Due under these filters"
          actions={<Button onClick={onBack}>Back to Recall view</Button>}
        >
          A Sync or a drill changed the queue since the Recall view loaded.
        </EmptyCard>
      </div>
    );
  return (
    <div className={styles.body}>
      {layout === "desktop" ? (
        <div className={styles.queue}>
          <QueueSkeleton />
        </div>
      ) : (
        <div className={styles.chipsArea}>
          <QueueSkeleton />
        </div>
      )}
      <div className={styles.boardArea}>
        <Board
          position="8/8/8/8/8/8/8/8 w - -"
          orientation="white"
          label="Empty board while the Due gaps load"
          className={styles.board}
        />
      </div>
      <div className={styles.side}>
        <output className={styles.loading}>Loading the Due gaps…</output>
      </div>
    </div>
  );
}

function ActiveDrill({
  practice,
  gap,
  layout,
  recallView,
}: {
  practice: ShownPractice;
  gap: RecallGap | null;
  layout: Layout;
  recallView: RecallViewStore;
}) {
  // The session always has its gap here; the guard keeps the types honest
  if (!gap) return null;
  return (
    <Drill
      practice={practice}
      gap={gap}
      layout={layout}
      recallView={recallView}
    />
  );
}

function Drill({
  practice,
  gap,
  layout,
  recallView,
}: {
  practice: ShownPractice;
  gap: RecallGap;
  layout: Layout;
  recallView: RecallViewStore;
}) {
  const { drill, fen, squareStyles, arrows, play, typeMove, yourTurn } =
    useDrill(gap, recallView.finishDrill);
  const reducedMotion = useMediaQuery(REDUCED_MOTION);
  const { saveState } = practice;
  const strip = stripFor(drill, { gap, saveState });
  const name = gapName(gap);
  const heading = useRef<HTMLHeadingElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const color = gap.color === "white" ? "White" : "Black";
  const line = drillLine(drill);

  // A new drill starts at its gap's name, since the button that started it is gone
  useEffect(() => heading.current?.focus(), []);
  // Once saved, Enter goes on
  useEffect(() => {
    if (drill.done && saveState === "saved") next.current?.focus();
  }, [drill.done, saveState]);

  const session = practice.kind === "session" && practice.gap ? practice : null;
  const last = session ? session.index + 1 >= session.queue.length : false;
  const actions = drill.done && (
    <StripActions>
      {practice.kind === "session" || practice.offSchedule ? (
        <Button
          ref={next}
          variant="primary"
          size="lg"
          fullWidth={layout === "phone"}
          disabled={saveState !== "saved"}
          onClick={recallView.nextDrill}
        >
          {last || practice.kind === "drill" ? "See results" : "Next gap"}
        </Button>
      ) : (
        <>
          <Button
            ref={next}
            variant="primary"
            size={layout === "phone" ? "lg" : "md"}
            disabled={saveState === "saving"}
            onClick={recallView.drillAgain}
          >
            Drill again
          </Button>
          <Button
            size={layout === "phone" ? "lg" : "md"}
            onClick={recallView.endPractice}
          >
            Back to Recall view
          </Button>
        </>
      )}
    </StripActions>
  );

  const board = (
    <Board
      position={fen}
      orientation={gap.color}
      arrows={arrows}
      squareStyles={squareStyles}
      play={play}
      animate={!reducedMotion}
      label={`Board: ${line.length ? formatLine(line) : "the starting position"}. You play ${color}.`}
      className={styles.board}
    />
  );

  const queue = session && (
    <QueueChips
      queue={session.queue}
      index={session.index}
      attempts={session.attempts}
      phone={layout === "phone"}
    />
  );

  if (layout === "phone") {
    return (
      <div className={styles.phoneBody}>
        {queue}
        <h1 ref={heading} tabIndex={-1} className={styles.phoneName}>
          {name}
        </h1>
        <p className={styles.phoneLine}>
          {formatLine(line) || "Start position"}
        </p>
        {!drill.done && (
          <div className={`${styles.prompt} ${styles[strip.tone]}`}>
            <p className={styles.promptTitle}>{strip.title}</p>
            {strip.detail && (
              <p className={styles.promptDetail}>{strip.detail}</p>
            )}
            {strip.note && <p className={styles.promptNote}>{strip.note}</p>}
          </div>
        )}
        <div className={styles.boardArea}>{board}</div>
        <Tray
          open={drill.done}
          tone={strip.tone === "pass" ? "pass" : "fail"}
          announce={strip.announce ?? ""}
        >
          <div className={`${styles.trayText} ${styles[strip.tone]}`}>
            <StripText
              strip={strip}
              saveState={saveState}
              onRetrySave={recallView.retrySave}
            />
          </div>
          {actions}
        </Tray>
      </div>
    );
  }

  return (
    <div className={styles.body}>
      {session &&
        (layout === "desktop" ? (
          <div className={styles.queue}>
            <QueueColumn
              queue={session.queue}
              index={session.index}
              attempts={session.attempts}
            />
          </div>
        ) : (
          <div className={styles.chipsArea}>{queue}</div>
        ))}
      <div className={styles.boardArea}>{board}</div>
      <div className={styles.side}>
        <h1 ref={heading} tabIndex={-1} className={styles.name}>
          {name}
        </h1>
        <StatusStrip
          strip={strip}
          saveState={saveState}
          onRetrySave={recallView.retrySave}
          onTypeMove={drill.done ? undefined : typeMove}
          yourTurn={yourTurn}
        />
        <section className={styles.linePanel} aria-label="Line">
          <p className={styles.eyebrow}>Line</p>
          <p className={styles.line}>
            {lineTail(line, STRIP_LINE_CHARS) || "Start position"}
          </p>
        </section>
        {actions}
      </div>
    </div>
  );
}
