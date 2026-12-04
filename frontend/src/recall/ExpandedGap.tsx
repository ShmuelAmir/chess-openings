import {
  useEffect,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { ArrowUpRight } from "lucide-react";
import type { GapGame, RecallGap } from "../backend/backend";
import { Board } from "../ui/Board";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { Pill } from "../ui/Pill";
import { VisuallyHidden } from "../ui/VisuallyHidden";
import {
  closeProgress,
  drillLabel,
  gapArrows,
  isolates,
  rovingIndex,
  shortDate,
  timeline,
} from "./detailState";
import styles from "./ExpandedGap.module.css";

const ISOLATE = "data-isolate";

/**
 * Hover, keyboard focus or a tap on a move isolates its arrow
 * (docs/design/accessibility.md, "Hover to isolate"). Hover and focus last while they do; a tap (or a
 * click, or Enter) pins it until the same item is pressed again, a press
 * lands elsewhere, or focus leaves the isolate items.
 */
function useIsolate() {
  const [hovered, setHovered] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);

  useEffect(() => {
    if (pinned === null) return;
    const onDown = (e: globalThis.PointerEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest(`[${ISOLATE}]`))
        setPinned(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [pinned]);

  const hover = (san: string) => ({
    onPointerEnter: (e: PointerEvent) => {
      if (e.pointerType === "mouse") setHovered(san);
    },
    onPointerLeave: (e: PointerEvent) => {
      if (e.pointerType === "mouse") setHovered(null);
    },
  });
  const focus = (san: string) => ({
    [ISOLATE]: san,
    onFocus: (e: FocusEvent<HTMLElement>) => {
      // A tap or click focuses too, but only the keyboard shows a ring
      if (e.currentTarget.matches(":focus-visible")) setFocused(san);
    },
    onBlur: (e: FocusEvent) => {
      setFocused(null);
      const next = e.relatedTarget;
      if (!(next instanceof Element) || !next.closest(`[${ISOLATE}]`))
        setPinned(null);
    },
  });
  const toggle = (san: string) =>
    setPinned((current) => (current === san ? null : san));

  return {
    isolated: hovered ?? focused ?? pinned,
    pinned,
    hover,
    focus,
    toggle,
  };
}

type Isolate = ReturnType<typeof useIsolate>;

type ExpandedGapProps = {
  gap: RecallGap;
  /** The Due gaps' position keys; null while unknown. */
  due: readonly string[] | null;
  onDrill: () => void;
};

/** The expanded gap, "Board-led": the board, and beside it a column as tall. */
export function ExpandedGap({ gap, due, onDrill }: ExpandedGapProps) {
  const isolate = useIsolate();
  const book = gap.book_moves;
  const dims = (san: string, tone: "wrong" | "book" = "wrong") =>
    !isolates(isolate.isolated, book, { san, tone });
  const progress = closeProgress(gap);
  const side = gap.color === "white" ? "White" : "Black";

  return (
    <div className={styles.detail}>
      <Board
        className={styles.board}
        position={gap.position_key}
        orientation={gap.color}
        arrows={gapArrows(gap)}
        shown={(arrow) => !dims(arrow.san, arrow.tone)}
        label={`The gap's position, ${side} to move`}
      />
      <div className={styles.side}>
        <MovePills gap={gap} isolate={isolate} dims={dims} />
        <ResultTimeline games={gap.games} isolate={isolate} dims={dims} />
        <OccurrenceList games={gap.games} isolate={isolate} dims={dims} />
        <CloseProgressPips {...progress} />
        <div className={styles.actions}>
          <Button size="sm" onClick={onDrill}>
            {drillLabel(gap, due)}
          </Button>
          {gap.studies.map((study) => (
            <a
              key={study.id}
              className={styles.link}
              href={study.url}
              target="_blank"
              rel="noreferrer"
            >
              Open in {study.name}
              <Icon icon={ArrowUpRight} size={16} />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

type Dims = (san: string, tone?: "wrong" | "book") => boolean;

function MovePills({
  gap,
  isolate,
  dims,
}: {
  gap: RecallGap;
  isolate: Isolate;
  dims: Dims;
}) {
  const pill = (san: string, tone: "wrong" | "book", count?: number) => (
    <li key={`${tone}-${san}`}>
      <button
        type="button"
        className={`${styles.pillButton} ${dims(san, tone) ? styles.dim : ""}`}
        aria-pressed={isolate.pinned === san}
        onClick={() => isolate.toggle(san)}
        {...isolate.hover(san)}
        {...isolate.focus(san)}
      >
        <Pill tone={tone} mono>
          {san}
          {count !== undefined && (
            <span className={styles.count}>
              ×{count}
              <VisuallyHidden> times</VisuallyHidden>
            </span>
          )}
        </Pill>
      </button>
    </li>
  );
  return (
    <ul className={styles.moves} aria-label="Moves">
      {gap.wrong_moves.map((w) => pill(w.san, "wrong", w.count))}
      <li className={styles.arrowText}>
        → Book<VisuallyHidden> moves:</VisuallyHidden>
      </li>
      {gap.book_moves.map((san) => pill(san, "book"))}
    </ul>
  );
}

const RESULT_WORD: Record<GapGame["result"], string> = {
  win: "win",
  draw: "draw",
  loss: "loss",
  "": "result unknown",
};

const DOT_CLASS: Record<GapGame["result"], string | undefined> = {
  win: styles.win,
  draw: styles.draw,
  loss: styles.loss,
  "": styles.unknown,
};

function ResultTimeline({
  games,
  isolate,
  dims,
}: {
  games: readonly GapGame[];
  isolate: Isolate;
  dims: Dims;
}) {
  const [active, setActive] = useState(0);
  const line = timeline(games);
  if (!line) return null;
  const current = Math.min(active, games.length - 1);
  const range =
    line.first === line.last
      ? shortDate(line.first)
      : `${shortDate(line.first)} – ${shortDate(line.last)}`;
  // One Tab stop for the whole line; the arrow keys move between its dots
  const step = (e: KeyboardEvent<HTMLDivElement>) => {
    const next = rovingIndex(e.key, current, line.at);
    if (next === null) return;
    e.preventDefault();
    const dots = e.currentTarget.querySelectorAll("button");
    dots[next]?.focus();
  };
  return (
    <div className={styles.when}>
      <div className={styles.eyebrow}>When · {range}</div>
      {/* Focus sits on one dot at a time (a roving tabindex), not the toolbar */}
      {/* oxlint-disable-next-line jsx-a11y/interactive-supports-focus */}
      <div
        role="toolbar"
        aria-label="Occurrences by date"
        className={styles.line}
        onKeyDown={step}
      >
        {games.map((game, i) => {
          const name = `${shortDate(game.date)}, ${game.move_played}, ${RESULT_WORD[game.result]}`;
          const focus = isolate.focus(game.move_played);
          return (
            <button
              key={game.url}
              type="button"
              className={styles.dotSlot}
              style={{ left: `${line.at[i] ?? 50}%` }}
              tabIndex={i === current ? 0 : -1}
              aria-label={name}
              aria-pressed={isolate.pinned === game.move_played}
              title={name}
              onClick={() => isolate.toggle(game.move_played)}
              {...isolate.hover(game.move_played)}
              {...focus}
              onFocus={(e) => {
                setActive(i);
                focus.onFocus(e);
              }}
            >
              {/* A CSS-drawn dot: its shape and colour carry the result */}
              <span
                className={`${styles.dot} ${DOT_CLASS[game.result] ?? ""} ${dims(game.move_played) ? styles.dim : ""}`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function siteOf(url: string): string {
  return url.includes("lichess.org") ? "Lichess" : "Chess.com";
}

function OccurrenceList({
  games,
  isolate,
  dims,
}: {
  games: readonly GapGame[];
  isolate: Isolate;
  dims: Dims;
}) {
  return (
    <ul className={styles.list} aria-label="Occurrences">
      {games.map((game) => (
        <li
          key={game.url}
          className={`${styles.occurrence} ${dims(game.move_played) ? styles.dim : ""}`}
          {...isolate.hover(game.move_played)}
        >
          <button
            type="button"
            className={styles.occurrenceButton}
            aria-pressed={isolate.pinned === game.move_played}
            onClick={() => isolate.toggle(game.move_played)}
            {...isolate.focus(game.move_played)}
          >
            <Pill tone="wrong" size="sm" mono>
              {game.move_played}
            </Pill>
            <span className={styles.meta}>
              {shortDate(game.date)}
              <span className={styles.muted}> · {game.time_class}</span>
            </span>
            <span
              className={`${styles.result} ${DOT_CLASS[game.result] ?? ""}`}
            >
              {game.result ? RESULT_WORD[game.result] : "–"}
              {!game.result && <VisuallyHidden>result unknown</VisuallyHidden>}
            </span>
          </button>
          <a
            className={styles.gameLink}
            href={game.url}
            target="_blank"
            rel="noreferrer"
            {...isolate.focus(game.move_played)}
          >
            <Icon icon={ArrowUpRight} size={16} />
            <VisuallyHidden>
              Open the {shortDate(game.date)} game on {siteOf(game.url)}
            </VisuallyHidden>
          </a>
        </li>
      ))}
    </ul>
  );
}

function CloseProgressPips({
  done,
  of,
  text,
}: {
  done: number;
  of: number;
  text: string;
}) {
  return (
    <div className={styles.pips}>
      <span className={styles.pipRow} aria-hidden="true">
        {Array.from({ length: of }, (_, i) => (
          <span
            key={i}
            className={`${styles.pip} ${i < done ? styles.on : ""}`}
          />
        ))}
      </span>
      <span>{text}</span>
    </div>
  );
}
