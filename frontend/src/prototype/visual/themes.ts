// PROTOTYPE: "Visual direction" (#141), map "Redesign the site" (#136). Never merged.
// The three directions' board and chart settings: what CSS can't reach inside react-chessboard and
// recharts. Everything else about a direction lives in visual.css under .vd-<key>.
import type { CSSProperties } from "react";

export type Theme = {
  key: "A" | "B" | "C";
  name: string;
  board: {
    light: string;
    dark: string;
    whiteFill: string; // fill of the white pieces (react-chessboard's default set takes a fill)
    pieceSet?: "default" | "ink" | "lifted"; // PROTOTYPE (#148): treatments of the default set
    radius: number;
    notation: CSSProperties;
    lastMove: string;
    selected: string;
    target: string;
    bad: string;
    arrow: string;
    shadow: string;
  };
  chart: {
    line: string;
    area: string; // "" for no area under the line
    bar: string;
    barHot: string;
    grid: string;
    axis: string;
    font: string;
    strokeWidth: number;
    dot: boolean;
    radius: number;
  };
  answers: { palette: string; type: string; density: string; board: string; chart: string; why: string };
};

export const THEMES: Theme[] = [
  {
    key: "A",
    name: "Study hall",
    board: {
      light: "#efe7d4",
      dark: "#8ea07c",
      whiteFill: "#fffdf6",
      radius: 2,
      notation: { fontFamily: "'IBM Plex Mono', ui-monospace, monospace", fontSize: 10, fontWeight: 500 },
      lastMove: "rgba(214, 170, 60, 0.42)",
      selected: "rgba(214, 170, 60, 0.6)",
      target: "radial-gradient(circle, rgba(42, 38, 32, 0.28) 20%, transparent 22%)",
      bad: "rgba(181, 83, 44, 0.5)",
      arrow: "#2f6b4f",
      shadow: "0 1px 0 #d9cfba",
    },
    chart: { line: "#2f6b4f", area: "", bar: "#cdbf9f", barHot: "#b5532c", grid: "#e6dccb", axis: "#7a7064", font: "'IBM Plex Mono', ui-monospace, monospace", strokeWidth: 1.75, dot: true, radius: 0 },
    answers: {
      palette: "Light and warm. Paper #f6f1e7, ink #2a2620, one deep green accent #2f6b4f for actions and passes, terracotta #b5532c for Due and fails. Everything else is shades of the paper.",
      type: "Fraunces (serif) for titles and the big numbers, Inter for text, IBM Plex Mono for move lines. Scale 12 / 14 / 18 / 28 / 44.",
      density: "Calm and roomy. No cards: the gap list is rows split by hairlines, like a ledger. 4px corners, no shadows.",
      board: "Sage and cream squares, off-white pieces, small mono coordinates, an amber last-move tint and a green arrow for the Book move.",
      chart: "A thin green line with dots on a hairline grid, no fill. The Miss Depth bars are paper-toned, with the earliest misses (2nd–3rd move) in terracotta. Labels in mono.",
      why: "Feels like a study notebook: serious and quiet, and the board's colours carry the warmth. The risk is that it reads as a library rather than a tool.",
    },
  },
  {
    key: "B",
    name: "Night console",
    board: {
      light: "#a3aebd",
      dark: "#55657a",
      whiteFill: "#f4f6f9",
      radius: 0,
      notation: { fontFamily: "'JetBrains Mono', ui-monospace, monospace", fontSize: 10, fontWeight: 700 },
      lastMove: "rgba(245, 176, 65, 0.45)",
      selected: "rgba(245, 176, 65, 0.6)",
      target: "radial-gradient(circle, rgba(15, 18, 24, 0.4) 20%, transparent 22%)",
      bad: "rgba(248, 81, 73, 0.55)",
      arrow: "#f5b041",
      shadow: "0 0 0 1px #2a313c",
    },
    chart: { line: "#f5b041", area: "#f5b04122", bar: "#3a4452", barHot: "#f85149", grid: "#232a34", axis: "#8b95a3", font: "'JetBrains Mono', ui-monospace, monospace", strokeWidth: 2, dot: false, radius: 0 },
    answers: {
      palette: "Dark and cool. Slate #0f1218 / #171c24, text #e8ecf1, one amber accent #f5b041 for Due, the Practise button and the chart. Green #3fb950 / red #f85149 for verdicts only.",
      type: "Inter Tight for everything at 13px base, JetBrains Mono for move lines, counts and dates, so numbers line up in columns. Scale 11 / 13 / 15 / 22 / 36.",
      density: "Dense. The gap list is a table with columns (line · played · book · occurrences · status), 1px borders, square corners, so more gaps fit above the fold.",
      board: "Blue-grey squares that sit back in the dark, bold mono coordinates, amber last-move and arrow.",
      chart: "An amber line over a faint amber area and a barely-there grid; bars in slate with the earliest misses in red. Mono labels.",
      why: "Feels like an analysis tool built for evening sessions after games. The risk is that it's cold, and the density hides the one next action unless the amber stays rare.",
    },
  },
  {
    key: "C",
    name: "Bright coach",
    board: {
      light: "#eceeff",
      dark: "#8f97e0",
      whiteFill: "#ffffff",
      radius: 14,
      notation: { fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif", fontSize: 11, fontWeight: 700 },
      lastMove: "rgba(255, 196, 0, 0.5)",
      selected: "rgba(255, 196, 0, 0.65)",
      target: "radial-gradient(circle, rgba(79, 70, 229, 0.45) 20%, transparent 22%)",
      bad: "rgba(250, 82, 82, 0.55)",
      arrow: "#12b886",
      shadow: "0 10px 30px rgba(79, 70, 229, 0.18)",
    },
    chart: { line: "#4f46e5", area: "#4f46e533", bar: "#c7cbf7", barHot: "#ff6b4a", grid: "#eef0fb", axis: "#6b6f93", font: "'Plus Jakarta Sans', system-ui, sans-serif", strokeWidth: 3.5, dot: true, radius: 6 },
    answers: {
      palette: "Light and saturated. Cool off-white #f4f5fb, white cards, navy ink #1b1d3a, indigo #4f46e5 for actions, coral #ff6b4a for Due, mint #12b886 for passes.",
      type: "Plus Jakarta Sans throughout, heavy (800) titles and big numbers, JetBrains Mono for move lines. Scale 12 / 14 / 17 / 26 / 48.",
      density: "Airy. Every gap is a rounded card (14px) with a soft shadow; pill buttons and pill status tags. The Practise button is big and indigo.",
      board: "Periwinkle squares, rounded board corners, soft shadow, bold coordinates; a mint arrow for the Book move.",
      chart: "A thick indigo line over a gradient fill with big dots; rounded bars, the earliest misses in coral.",
      why: "Feels like a friendly trainer app that wants you back tomorrow. The risk is that it reads as casual or childish for a serious player.",
    },
  },
];
