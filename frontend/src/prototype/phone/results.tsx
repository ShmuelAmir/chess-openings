// PROTOTYPE (#140). The results page's list, the same in every variant: the question is where it sits.
import type { Session } from "../recall-loop/shared";

export function ResultsList({ ses }: { ses: Session }) {
  const s = ses.s!;
  return (
    <div className="wf-col" style={{ gap: 0 }}>
      {s.queue.map((g, i) => (
        <div key={g.n} className="ph-row" style={{ alignItems: "start" }}>
          <span style={{ width: 18, fontWeight: 700 }}>{s.results[i] === undefined ? "–" : s.results[i] ? "✓" : "✗"}</span>
          <span className="wf-grow">
            <div style={{ fontWeight: 600 }}>{g.name}</div>
            <div className="wf-muted">{s.results[i] === undefined ? "Not reached · still Due" : s.results[i] ? (g.closed ? "Passed · stays Closed" : "Passed · Due again in 1 day") : "Failed at move 6 · Due again now"}</div>
          </span>
        </div>
      ))}
    </div>
  );
}

export function resultsTitle(ses: Session) {
  const s = ses.s!;
  return `${s.results.filter(Boolean).length} of ${s.results.length} passed`;
}
