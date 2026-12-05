import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { Icon } from "../ui/Icon";
import { VisuallyHidden } from "../ui/VisuallyHidden";
import styles from "./SetupSteps.module.css";

export type SetupStepNumber = 1 | 2 | 3;

const STEPS = [
  {
    title: "Sign in with Lichess",
    description: "Your Repertoire comes from the Lichess Studies you own.",
  },
  {
    title: "Link your Chess.com account",
    description: "Its games are checked against your Repertoire.",
  },
  {
    title: "First Sync",
    description: "Fetches your games and finds your Recall Gaps.",
  },
] as const;

/**
 * The setup page's three steps, each in its own numbered square: the ones
 * done tick off with what they found (`done`), the current one holds its
 * action (`children`), and the ones after it wait, faded.
 */
export function SetupSteps({
  current,
  done,
  children,
}: {
  current: SetupStepNumber;
  /** What steps 1 and 2 say once done: "Signed in as … · 4 Studies". */
  done: readonly [ReactNode, ReactNode];
  /** The current step's action. */
  children: ReactNode;
}) {
  return (
    <ol className={styles.steps}>
      {STEPS.map((step, i) => {
        const number = i + 1;
        const state =
          number < current ? "done" : number === current ? "now" : "later";
        return (
          <li
            key={step.title}
            className={`${styles.step} ${styles[state]}`}
            aria-current={state === "now" ? "step" : undefined}
          >
            <span className={styles.number} aria-hidden="true">
              {state === "done" ? <Icon icon={Check} size={16} /> : number}
            </span>
            <div className={styles.text}>
              <h2 className={styles.title}>
                <VisuallyHidden>Step {number}: </VisuallyHidden>
                {step.title}
                {state === "done" && <VisuallyHidden> (done)</VisuallyHidden>}
              </h2>
              <div className={styles.description}>
                {state === "done" ? done[i] : step.description}
              </div>
              {state === "now" && (
                <div className={styles.action}>{children}</div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
