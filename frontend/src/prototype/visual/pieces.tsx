// PROTOTYPE (#141). Fixtures, the themed board and the themed charts, shared by every direction:
// only the look varies, the structure is the approved one (#138 D, #139 D, #140 C).
import { useMemo, useState, type CSSProperties } from "react";
import { Chess, type Square } from "chess.js";
import { Chessboard, defaultPieces } from "react-chessboard";
import type { PieceRenderObject } from "react-chessboard";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Theme } from "./themes";

export type VGap = {
  n: number;
  name: string;
  color: "white" | "black";
  line: string;
  occ: number;
  due: boolean;
  dueIn: string;
  played: string;
  book: string[];
  tag?: "New" | "Reopened" | "Closed";
  study: string;
};

// From the sample account, as in the earlier prototypes
export const GAPS: VGap[] = [
  { n: 1, name: "Sicilian Defense – Najdorf", color: "black", line: "1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3", occ: 3, due: true, dueIn: "Due", played: "e6×1, Nc6×1, g6×1", book: ["a6"], study: "Sicilian Defense Najdorf" },
  { n: 2, name: "Italian Game – Giuoco Piano", color: "white", line: "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5", occ: 3, due: true, dueIn: "Due", played: "O-O×2, Nc3×1", book: ["c3", "d3"], tag: "Reopened", study: "Italian Game Giuoco Piano" },
  { n: 3, name: "Caro-Kann Defense", color: "black", line: "1.e4 c6 2.d4 d5 3.e5", occ: 2, due: true, dueIn: "Due", played: "c5×1, e6×1", book: ["Bf5"], tag: "New", study: "Caro Kann Defense" },
  { n: 4, name: "Caro-Kann Defense", color: "black", line: "1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4", occ: 2, due: false, dueIn: "Due in 2 days", played: "Nf6×1, Nd7×1", book: ["Bf5"], study: "Caro Kann Defense" },
  { n: 5, name: "Sicilian Defense – Najdorf", color: "black", line: "1.e4 c5 2.Nf3 d6 3.d4", occ: 1, due: true, dueIn: "Due", played: "Nf6×1", book: ["cxd4"], study: "Sicilian Defense Najdorf" },
  { n: 6, name: "London System", color: "white", line: "1.d4 d5 2.Bf4 Nf6 3.e3 c5", occ: 1, due: true, dueIn: "Due", played: "dxc5×1", book: ["c3"], tag: "New", study: "London System" },
  { n: 7, name: "Queen's Gambit Declined", color: "white", line: "1.d4 d5 2.c4 e6 3.Nc3 Nf6", occ: 2, due: false, dueIn: "Closed", played: "Bf4×1, Nf3×1", book: ["Bg5", "cxd5"], tag: "Closed", study: "London System" },
];

export const STUDIES = [
  { name: "Italian Game Giuoco Piano", color: "White", due: 1 },
  { name: "London System", color: "White", due: 1 },
  { name: "Caro Kann Defense", color: "Black", due: 1 },
  { name: "Sicilian Defense Najdorf", color: "Black", due: 2 },
];

export const TREND = [
  { m: "Jul", rate: 34, games: 22 },
  { m: "Aug", rate: 33, games: 28 },
  { m: "Sep", rate: 31, games: 19 },
  { m: "Oct", rate: 29, games: 31 },
  { m: "Nov", rate: 27, games: 26 },
  { m: "Dec", rate: 24, games: 12 },
];

export const DEPTHS = [
  { d: "2nd", n: 1 },
  { d: "3rd", n: 4 },
  { d: "4th", n: 7 },
  { d: "5th", n: 6 },
  { d: "6th", n: 3 },
  { d: "7th", n: 2 },
  { d: "8th", n: 1 },
  { d: "9th", n: 0 },
  { d: "10+", n: 1 },
];

export function gapFen(g: VGap) {
  const c = new Chess();
  for (const t of g.line.split(" ")) {
    const san = t.replace(/^\d+\./, "");
    if (san) c.move(san);
  }
  return c.fen();
}

export function lineTokens(line: string) {
  return line.split(" ");
}

export function usePieces(theme: Theme): PieceRenderObject {
  return useMemo(() => {
    const out: PieceRenderObject = {};
    // PROTOTYPE (#148): "ink" fills Black's pieces navy instead of pure black; "lifted" adds a soft
    // shadow under every piece so they stand off the periwinkle squares
    const set = theme.board.pieceSet ?? "default";
    const blackFill = set === "default" ? undefined : "#1b1d3a";
    const svgStyle = set === "lifted" ? { filter: "drop-shadow(0 2px 1.5px rgba(27,29,58,.35))" } : undefined;
    for (const [k, render] of Object.entries(defaultPieces))
      out[k] = k.startsWith("w")
        ? (p) => render({ ...p, fill: theme.board.whiteFill, svgStyle: { ...p?.svgStyle, ...svgStyle } })
        : (p) => render({ ...p, ...(blackFill ? { fill: blackFill } : {}), svgStyle: { ...p?.svgStyle, ...svgStyle } });
    return out;
  }, [theme]);
}

/** A static themed board: the gap position in a list, or a results thumbnail. */
export function StaticBoard({ theme, gap, width }: { theme: Theme; gap: VGap; width: number | string }) {
  const pieces = usePieces(theme);
  const b = theme.board;
  return (
    <div style={{ width, borderRadius: b.radius, overflow: "hidden", boxShadow: b.shadow }}>
      <Chessboard
        options={{
          id: `static-${theme.key}-${gap.n}`,
          position: gapFen(gap),
          boardOrientation: gap.color,
          pieces,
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

export type Verdict = null | { pass: boolean; played: string; from: string; to: string };

/** The drill board: play one move at the gap; a Book move passes, anything else fails and shows the Book move's arrow. */
export function DrillBoard({ theme, gap, verdict, onMove }: { theme: Theme; gap: VGap; verdict: Verdict; onMove: (v: Verdict) => void }) {
  const pieces = usePieces(theme);
  const b = theme.board;
  const fen = useMemo(() => gapFen(gap), [gap]);
  const [selected, setSelected] = useState<string | null>(null);

  const game = useMemo(() => new Chess(fen), [fen]);
  const after = useMemo(() => {
    if (!verdict?.pass) return fen;
    const c = new Chess(fen);
    c.move({ from: verdict.from, to: verdict.to, promotion: "q" });
    return c.fen();
  }, [fen, verdict]);
  const bookArrows = useMemo(() => {
    if (!verdict || verdict.pass) return [];
    return gap.book.map((san) => {
      const m = new Chess(fen).move(san);
      return { startSquare: m.from, endSquare: m.to, color: b.arrow };
    });
  }, [verdict, gap, fen, b.arrow]);

  const play = (from: string, to: string) => {
    if (verdict) return false;
    try {
      const m = new Chess(fen).move({ from, to, promotion: "q" });
      setSelected(null);
      onMove({ pass: gap.book.includes(m.san), played: m.san, from, to });
      return true;
    } catch {
      return false;
    }
  };

  const styles: Record<string, CSSProperties> = {};
  if (selected) {
    styles[selected] = { background: b.selected };
    for (const m of game.moves({ square: selected as Square, verbose: true })) styles[m.to] = { background: b.target };
  }
  if (verdict) {
    const tint = verdict.pass ? b.lastMove : b.bad;
    styles[verdict.from] = { background: tint };
    styles[verdict.to] = { background: tint };
  }
  const mine = gap.color[0];

  return (
    <div style={{ borderRadius: b.radius, overflow: "hidden", boxShadow: b.shadow }}>
      <Chessboard
        options={{
          id: `drill-${theme.key}`,
          position: after,
          boardOrientation: gap.color,
          pieces,
          arrows: bookArrows,
          squareStyles: styles,
          darkSquareStyle: { backgroundColor: b.dark },
          lightSquareStyle: { backgroundColor: b.light },
          darkSquareNotationStyle: { ...b.notation, color: b.light },
          lightSquareNotationStyle: { ...b.notation, color: b.dark },
          canDragPiece: ({ piece }) => !verdict && piece.pieceType[0] === mine,
          onPieceDrop: ({ sourceSquare, targetSquare }) => (targetSquare ? play(sourceSquare, targetSquare) : false),
          onSquareClick: ({ piece, square }) => {
            if (verdict) return;
            if (selected && game.moves({ square: selected as Square, verbose: true }).some((m) => m.to === square)) play(selected, square);
            else setSelected(piece?.pieceType[0] === mine && square !== selected ? square : null);
          },
        }}
      />
    </div>
  );
}

export function MissRateChart({ theme, height = 180 }: { theme: Theme; height?: number }) {
  const c = theme.chart;
  const tick = { fill: c.axis, fontFamily: c.font, fontSize: 11 };
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={TREND} margin={{ top: 10, right: 12, bottom: 0, left: -18 }}>
        <defs>
          <linearGradient id={`area-${theme.key}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c.area || "transparent"} />
            <stop offset="100%" stopColor="transparent" />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={c.grid} vertical={false} />
        <XAxis dataKey="m" tick={tick} axisLine={false} tickLine={false} />
        <YAxis domain={[0, 40]} ticks={[0, 10, 20, 30, 40]} tick={tick} axisLine={false} tickLine={false} unit="%" />
        <Tooltip contentStyle={{ fontFamily: c.font, fontSize: 12 }} formatter={(v) => [`${v}%`, "Miss Rate"]} />
        <Area
          type={theme.key === "B" ? "linear" : "monotone"}
          dataKey="rate"
          stroke={c.line}
          strokeWidth={c.strokeWidth}
          fill={c.area ? `url(#area-${theme.key})` : "none"}
          dot={c.dot ? { r: theme.key === "C" ? 5 : 3, fill: theme.key === "C" ? "#fff" : c.line, stroke: c.line, strokeWidth: 2 } : false}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function MissDepthChart({ theme, height = 150 }: { theme: Theme; height?: number }) {
  const c = theme.chart;
  const tick = { fill: c.axis, fontFamily: c.font, fontSize: 11 };
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={DEPTHS} margin={{ top: 10, right: 12, bottom: 0, left: -24 }}>
        <CartesianGrid stroke={c.grid} vertical={false} />
        <XAxis dataKey="d" tick={tick} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={tick} axisLine={false} tickLine={false} />
        <Tooltip cursor={{ fill: c.grid }} contentStyle={{ fontFamily: c.font, fontSize: 12 }} formatter={(v) => [v, "Misses"]} />
        <Bar dataKey="n" radius={[c.radius, c.radius, 0, 0]} isAnimationActive={false}>
          {DEPTHS.map((x, i) => <Cell key={x.d} fill={i <= 1 ? c.barHot : c.bar} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** The header's little Miss Rate trend. */
export function Spark({ theme }: { theme: Theme }) {
  const pts = TREND.map((t, i) => `${(i / (TREND.length - 1)) * 60},${16 - ((t.rate - 20) / 16) * 14}`).join(" ");
  return (
    <svg width="60" height="18" style={{ verticalAlign: "middle" }}>
      <polyline points={pts} fill="none" stroke={theme.chart.line} strokeWidth={theme.key === "C" ? 2.5 : 1.5} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
