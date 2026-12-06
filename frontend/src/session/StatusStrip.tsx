import { useId, useState, type FormEvent, type ReactNode } from "react";
import type { SaveState } from "../recall/recallView";
import type { Strip } from "./sessionText";
import type { TypedMoveError } from "./useDrill";
import styles from "./StatusStrip.module.css";

export type StatusStripProps = {
  strip: Strip;
  saveState: SaveState;
  onRetrySave: () => void;
  /** The "Type a move" field, on desktop and mid-width while the attempt runs. */
  onTypeMove?: (text: string) => TypedMoveError | null;
  /** Whose turn it is, for the field's error. */
  yourTurn: boolean;
  className?: string;
};

/**
 * The prompt, the verdict, "also Book", saving and save failed, in one card
 * coloured by its tone, and the "Type a move" field. The verdict is
 * announced politely.
 */
export function StatusStrip({
  strip,
  saveState,
  onRetrySave,
  onTypeMove,
  yourTurn,
  className,
}: StatusStripProps) {
  return (
    <div
      className={[styles.strip, styles[strip.tone], className]
        .filter(Boolean)
        .join(" ")}
    >
      <StripText
        strip={strip}
        saveState={saveState}
        onRetrySave={onRetrySave}
      />
      <div className={styles.live} aria-live="polite">
        {strip.announce ?? ""}
      </div>
      {onTypeMove && <TypeMove onTypeMove={onTypeMove} yourTurn={yourTurn} />}
    </div>
  );
}

/** The strip's words; the phone tray shows the same. */
export function StripText({
  strip,
  saveState,
  onRetrySave,
}: {
  strip: Strip;
  saveState: SaveState;
  onRetrySave: () => void;
}) {
  return (
    <>
      <p className={styles.title}>{strip.title}</p>
      {strip.detail && <p className={styles.detail}>{strip.detail}</p>}
      {strip.note && <p className={styles.note}>{strip.note}</p>}
      {saveState === "saving" && <p className={styles.saving}>Saving…</p>}
      {saveState === "failed" && (
        <p className={styles.failed}>
          Couldn't save this attempt ·{" "}
          <button type="button" className={styles.retry} onClick={onRetrySave}>
            Retry
          </button>
        </p>
      )}
    </>
  );
}

const ERRORS: Record<TypedMoveError, string> = {
  illegal: "can't be played here",
  unreadable: "isn't a move: type SAN (Nf3) or squares (g1f3)",
};

function TypeMove({
  onTypeMove,
  yourTurn,
}: {
  onTypeMove: (text: string) => TypedMoveError | null;
  yourTurn: boolean;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const id = useId();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!yourTurn) {
      setError("Wait for the opponent's move");
      return;
    }
    const problem = onTypeMove(text);
    if (problem) {
      setError(`${text.trim() || "That"} ${ERRORS[problem]}`);
    } else {
      setText("");
      setError(null);
    }
  };

  return (
    <form className={styles.form} onSubmit={submit}>
      <label htmlFor={`${id}-move`} className={styles.label}>
        Type a move
      </label>
      <input
        id={`${id}-move`}
        className={styles.input}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setError(null);
        }}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        placeholder="Nf3 or g1f3"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && (
        <p id={`${id}-error`} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

export function StripActions({ children }: { children: ReactNode }) {
  return <div className={styles.actions}>{children}</div>;
}
