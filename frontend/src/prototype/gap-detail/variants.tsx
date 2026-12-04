// PROTOTYPE: "Expanded gap detail and piece set" (#148), map "Redesign the site" (#136). Never merged.
// Three structurally different expanded Recall Gaps in "Bright coach" (#141). Each shows only what the
// API already gives a gap (RecallGap in backend/backend.ts): the position, wrong moves with counts, Book
// moves, every occurrence (game url, date, time class, move played, result), progress toward Closed and
// the Studies it belongs to.
import { useMemo, useState } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import { gapFen, GAPS, usePieces, type VGap } from "../visual/pieces";
import type { Theme } from "../visual/themes";
import type { DetailRenderer } from "../visual/screens";

// ---------- fixtures ----------

// Gap 1 gets 14 occurrences, to see how each variant copes with many; the rest stay at 1–3.
GAPS[0] = { ...GAPS[0]!, occ: 14, played: "e6×6, Nc6×5, g6×3" };

type Game = { url: string; date: string; time: "bullet" | "blitz" | "rapid"; played: string; result: "win" | "loss" | "draw" | "" };

function wrongMoves(g: VGap) {
  return g.played.split(", ").map((t) => {
    const [san, n] = t.split("×");
    return { san: san!, count: Number(n) };
  });
}

const TIMES = ["blitz", "rapid", "blitz", "bullet", "rapid"] as const;
const RESULTS = ["loss", "win", "loss", "draw", "win", "loss", ""] as const;

/** Most recent first, spread over the last few months. */
function gamesFor(g: VGap): Game[] {
  // round-robin across the wrong moves, so they aren't in blocks
  const left = wrongMoves(g);
  const moves: string[] = [];
  while (left.some((w) => w.count > 0)) for (const w of left) if (w.count-- > 0) moves.push(w.san);
  let day = new Date("2026-12-03T12:00:00Z").getTime();
  return moves.map((played, i) => {
    const out: Game = {
      url: i % 3 === 2 ? `https://www.chess.com/game/live/1${g.n}${i}` : `https://lichess.org/abc${g.n}${i}`,
      date: new Date(day).toISOString().slice(0, 10),
      time: TIMES[(i + g.n) % TIMES.length]!,
      played,
      result: RESULTS[(i + g.n) % RESULTS.length]!,
    };
    day -= (3 + ((i * 5 + g.n) % 9)) * 86400000;
    return out;
  });
}

function fmtDate(d: string) {
  return new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: d.startsWith("2026") ? undefined : "numeric" });
}
const site = (url: string) => (url.includes("lichess") ? "Lichess" : "Chess.com");

function progress(g: VGap) {
  return g.tag === "Closed" ? { done: 2, of: 2, closed: true } : { done: g.n % 3 === 1 ? 1 : 0, of: 2, closed: false };
}

const WRONG = "rgba(232, 69, 60, 0.85)";
const BOOK = "#12b886";

function arrowFor(fen: string, san: string, color: string) {
  try {
    const m = new Chess(fen).move(san);
    return { startSquare: m.from, endSquare: m.to, color };
  } catch {
    return null;
  }
}

/** The gap's position with arrows: Book moves in mint, the given wrong moves in red. */
function GapBoard({ theme, g, wrong, width }: { theme: Theme; g: VGap; wrong: string[]; width: number | string }) {
  const pieces = usePieces(theme);
  const b = theme.board;
  const fen = useMemo(() => gapFen(g), [g]);
  const arrows = [...g.book.map((s) => arrowFor(fen, s, BOOK)), ...wrong.map((s) => arrowFor(fen, s, WRONG))].filter((a) => a !== null);
  return (
    <div style={{ width, flex: "none", borderRadius: b.radius, overflow: "hidden", boxShadow: b.shadow }}>
      <Chessboard
        options={{
          id: `gd-${g.n}-${String(width)}`,
          position: fen,
          boardOrientation: g.color,
          pieces,
          arrows,
          allowDragging: false,
          showAnimations: false,
          darkSquareStyle: { backgroundColor: b.dark },
          lightSquareStyle: { backgroundColor: b.light },
          darkSquareNotationStyle: { ...b.notation, color: b.light },
          lightSquareNotationStyle: { ...b.notation, color: b.dark },
        }}
      />
    </div>
  );
}

function Result({ r }: { r: Game["result"] }) {
  if (!r) return <span className="vd-muted">–</span>;
  return <span className={`gd-res gd-res-${r}`}>{r}</span>;
}

function Pips({ g }: { g: VGap }) {
  const p = progress(g);
  return (
    <div className="gd-pips">
      {Array.from({ length: p.of }, (_, i) => <span key={i} className={i < p.done ? "on" : ""} />)}
      <span className="vd-muted">{p.closed ? "Closed · Book move in 2 real games since the last miss" : `${p.done} of ${p.of} real games with a Book move since the last miss`}</span>
    </div>
  );
}

function Actions({ g, onDrill }: { g: VGap; onDrill: () => void }) {
  return (
    <div className="gd-actions">
      <button className="vd-btn" onClick={onDrill}>{g.due ? "Drill this gap" : "Drill off-schedule"}</button>
      <a className="vd-link">Open in {g.study} ↗</a>
    </div>
  );
}

// ---------- A: "Table" — facts on top, a sortable-looking occurrences table, first 5 then Show all ----------

function DetailA({ theme, g, onDrill, phone }: Parameters<DetailRenderer>[0]) {
  const games = gamesFor(g);
  const [all, setAll] = useState(false);
  const shown = all ? games : games.slice(0, phone ? 3 : 5);
  const wm = wrongMoves(g);
  return (
    <div className={`gd gd-a ${phone ? "ph" : ""}`}>
      <div className="gd-a-top">
        <GapBoard theme={theme} g={g} wrong={[]} width={phone ? "45%" : 240} />
        <div className="gd-a-facts">
          <div className="gd-a-pair">
            <div><div className="vd-eyebrow">You played</div><div className="gd-wm">{wm.map((w) => <span key={w.san} className="gd-mv bad">{w.san}<small>×{w.count}</small></span>)}</div></div>
            <div><div className="vd-eyebrow">Book</div><div className="gd-wm">{g.book.map((s) => <span key={s} className="gd-mv good">{s}</span>)}</div></div>
          </div>
          {!phone && <Pips g={g} />}
          {!phone && <Actions g={g} onDrill={onDrill} />}
        </div>
      </div>
      {phone && <Pips g={g} />}
      <div>
        <div className="vd-eyebrow">Occurrences · {games.length} games</div>
        {phone ? (
          <div className="gd-a-rows">
            {shown.map((x) => (
              <a key={x.url} className="gd-a-prow">
                <span className="gd-mv bad sm">{x.played}</span>
                <span className="vd-grow">{fmtDate(x.date)} · {x.time}</span>
                <Result r={x.result} />
                <span className="vd-muted">↗</span>
              </a>
            ))}
          </div>
        ) : (
          <table className="gd-table">
            <thead><tr><th>Date</th><th>Time control</th><th>Played</th><th>Result</th><th>Game</th></tr></thead>
            <tbody>
              {shown.map((x) => (
                <tr key={x.url}>
                  <td>{fmtDate(x.date)}</td>
                  <td>{x.time}</td>
                  <td><span className="gd-mv bad sm">{x.played}</span></td>
                  <td><Result r={x.result} /></td>
                  <td><a className="vd-link">{site(x.url)} ↗</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {games.length > shown.length && <button className="gd-more" onClick={() => setAll(true)}>Show all {games.length} games</button>}
        {all && games.length > (phone ? 3 : 5) && <button className="gd-more" onClick={() => setAll(false)}>Show fewer</button>}
      </div>
      {phone && <Actions g={g} onDrill={onDrill} />}
    </div>
  );
}

// ---------- B: "By wrong move" — occurrences grouped under each wrong move; the picked one is drawn on the board ----------

function DetailB({ theme, g, onDrill, phone }: Parameters<DetailRenderer>[0]) {
  const games = gamesFor(g);
  const wm = wrongMoves(g);
  const [pick, setPick] = useState(wm[0]!.san);
  const [all, setAll] = useState(false);
  const group = games.filter((x) => x.played === pick);
  const shown = all ? group : group.slice(0, 4);
  return (
    <div className={`gd gd-b ${phone ? "ph" : ""}`}>
      <div className="gd-b-board">
        <GapBoard theme={theme} g={g} wrong={[pick]} width={phone ? "45%" : 260} />
        {phone && (
          <div className="gd-b-legend">
            <div><span className="gd-key bad" />You played <b className="vd-mono">{pick}</b></div>
            <div><span className="gd-key good" />Book <b className="vd-mono">{g.book.join(" / ")}</b></div>
            <Pips g={g} />
          </div>
        )}
        {!phone && (
          <div className="gd-b-legend">
            <div><span className="gd-key bad" />You played <b className="vd-mono">{pick}</b></div>
            <div><span className="gd-key good" />Book <b className="vd-mono">{g.book.join(" / ")}</b></div>
          </div>
        )}
      </div>
      <div className="gd-b-right">
        <div className="vd-eyebrow">{g.occ} times you left the Book here</div>
        <div className="gd-b-moves" role="radiogroup">
          {wm.map((w) => (
            <button key={w.san} role="radio" aria-checked={pick === w.san} className={pick === w.san ? "on" : ""} onClick={() => { setPick(w.san); setAll(false); }}>
              <span className="vd-mono">{w.san}</span>
              <span className="gd-b-bar"><span style={{ width: `${(w.count / g.occ) * 100}%` }} /></span>
              <b className="vd-num">{w.count}×</b>
            </button>
          ))}
        </div>
        <div className="gd-b-games">
          {shown.map((x) => (
            <a key={x.url} className="gd-b-game">
              <span className="vd-grow">{fmtDate(x.date)} <span className="vd-muted">· {x.time} · {site(x.url)}</span></span>
              <Result r={x.result} />
              <span className="vd-muted">↗</span>
            </a>
          ))}
          {group.length > shown.length && <button className="gd-more" onClick={() => setAll(true)}>+ {group.length - shown.length} more with {pick}</button>}
        </div>
        {!phone && <Pips g={g} />}
        <Actions g={g} onDrill={onDrill} />
      </div>
    </div>
  );
}

// ---------- C: "Board-led" — a big board, a result timeline, and a list that scrolls inside the board's height ----------

function DetailC({ theme, g, onDrill, phone }: Parameters<DetailRenderer>[0]) {
  const games = gamesFor(g);
  const wm = wrongMoves(g);
  const [hover, setHover] = useState<string | null>(null);
  const wrong = hover ? [hover] : wm.map((w) => w.san);
  const first = new Date(`${games[games.length - 1]!.date}T12:00:00Z`).getTime();
  const last = new Date(`${games[0]!.date}T12:00:00Z`).getTime();
  const span = Math.max(last - first, 1);
  const size = phone ? "100%" : 320;
  return (
    <div className={`gd gd-c ${phone ? "ph" : ""}`}>
      <GapBoard theme={theme} g={g} wrong={wrong} width={size} />
      <div className="gd-c-right" style={phone ? undefined : { height: 320 }}>
        <div className="gd-c-head">
          <div className="gd-wm">
            {wm.map((w) => <span key={w.san} className={`gd-mv bad ${hover && hover !== w.san ? "dim" : ""}`} onMouseEnter={() => setHover(w.san)} onMouseLeave={() => setHover(null)}>{w.san}<small>×{w.count}</small></span>)}
            <span className="vd-muted">→ Book</span>
            {g.book.map((s) => <span key={s} className="gd-mv good">{s}</span>)}
          </div>
        </div>
        <div>
          <div className="vd-eyebrow">When · {fmtDate(games[games.length - 1]!.date)} – {fmtDate(games[0]!.date)}</div>
          <div className="gd-c-time">
            {games.map((x) => (
              <span
                key={x.url}
                title={`${fmtDate(x.date)} · ${x.played} · ${x.result || "?"}`}
                className={`gd-dot gd-res-${x.result || "none"} ${hover && hover !== x.played ? "dim" : ""}`}
                style={{ left: `${games.length === 1 ? 50 : ((new Date(`${x.date}T12:00:00Z`).getTime() - first) / span) * 100}%` }}
              />
            ))}
          </div>
        </div>
        <div className="gd-c-list" style={phone ? { maxHeight: 220 } : undefined}>
          {games.map((x) => (
            <a key={x.url} className={`gd-c-game ${hover && hover !== x.played ? "dim" : ""}`} onMouseEnter={() => setHover(x.played)} onMouseLeave={() => setHover(null)}>
              <span className="gd-mv bad sm">{x.played}</span>
              <span className="vd-grow">{fmtDate(x.date)} <span className="vd-muted">· {x.time}</span></span>
              <Result r={x.result} />
              <span className="vd-muted">↗</span>
            </a>
          ))}
        </div>
        <Pips g={g} />
        <Actions g={g} onDrill={onDrill} />
      </div>
    </div>
  );
}

export const VARIANTS: { key: string; name: string; render: DetailRenderer; note: string }[] = [
  { key: "A", name: "Table", render: (a) => <DetailA {...a} />, note: "Facts beside the board as move pills, then every occurrence in a table (date, time control, move played, result, game link). Shows 5 (3 on phone), then 'Show all N games' grows the card. Plain and scannable; long gaps make a tall card." },
  { key: "B", name: "By wrong move", render: (a) => <DetailB {...a} />, note: "The occurrences grouped under each wrong move, with a share bar and count. Pick one: its red arrow goes on the board beside the Book move's mint arrow, and its games list below (4, then '+ N more'). Answers 'what do I keep playing here?'; the date order across moves is lost." },
  { key: "C", name: "Board-led", render: (a) => <DetailC {...a} />, note: "A bigger board with every wrong move's arrow. Beside it, a dot timeline of when you missed (coloured by result) and a list that scrolls inside the board's height, so the card never grows. Hover a move or a game to isolate its arrow. On phone the board goes full card width." },
];
