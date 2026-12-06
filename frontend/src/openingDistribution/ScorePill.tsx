import { Pill } from "../ui/Pill";

/** A score in percent: the win tone at 50% or more, the loss tone below. */
export function ScorePill({ score }: { score: number }) {
  return (
    <Pill tone={score >= 50 ? "result-win" : "result-loss"} size="sm">
      {score}%
    </Pill>
  );
}
