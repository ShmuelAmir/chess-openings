import type { ReactNode } from "react";
import styles from "./Pill.module.css";

export type PillTone =
  | "neutral"
  | "accent"
  | "due"
  | "pass"
  | "fail"
  | "book"
  | "wrong"
  | "new"
  | "reopened"
  | "closed"
  | "result-win"
  | "result-loss";

export type PillSize = "sm" | "md";

export type PillProps = {
  tone?: PillTone;
  size?: PillSize;
  /** JetBrains Mono, for moves ("Nf3", "O-O"). */
  mono?: boolean;
  className?: string;
  /** Always words: a tone never carries the meaning alone. */
  children: ReactNode;
};

const TONE_CLASS: Record<PillTone, string | undefined> = {
  neutral: styles.neutral,
  accent: styles.accent,
  due: styles.due,
  pass: styles.pass,
  fail: styles.fail,
  book: styles.book,
  wrong: styles.wrong,
  new: styles.new,
  reopened: styles.reopened,
  closed: styles.closed,
  "result-win": styles.resultWin,
  "result-loss": styles.resultLoss,
};

/** A static label with a tone: the score pill, Due badge, move pills and row tags. */
export function Pill({
  tone = "neutral",
  size = "md",
  mono = false,
  className,
  children,
}: PillProps) {
  const classes = [
    styles.pill,
    TONE_CLASS[tone],
    styles[size],
    mono && styles.mono,
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return <span className={classes}>{children}</span>;
}
