// PROTOTYPE (#144). Three Settings panes on the live sample account: the Lichess sign-in, the linked
// Chess.com account, Sync and the "not repertoire" list. A: one column of cards. B: sections behind a
// sub-nav, Studies as two lists. C: Studies first, the account and Sync folded into one strip.
import { useState } from "react";
import type { OwnedStudy, SyncSourceStatus } from "../../backend/backend";
import { lastSynced, StubToast, useStub, type Settings } from "./shared";

export type SetProps = { s: Settings; phone: boolean };

export const SET_ANSWERS: Record<string, { name: string; notes: string[] }> = {
  A: {
    name: "Column of cards",
    notes: [
      "Three cards top to bottom: Accounts, Sync, Studies. Everything visible on one scroll.",
      "Accounts: one row per service, each with its one action (Sign out / Change).",
      "Sync: last Sync, games, each source's state, and a Sync now button.",
      "Studies: the current switch list, with a count of how many are in the Repertoire.",
    ],
  },
  B: {
    name: "Sections",
    notes: [
      "A sub-nav inside the pane (Studies · Accounts · Sync) shows one section at a time; Studies opens first.",
      "Studies as two lists side by side, In Repertoire and Not repertoire; a button moves a Study across.",
      "Phone: the sub-nav becomes a segmented control, and the two lists stack.",
    ],
  },
  D: {
    name: "Mix: A's cards in a grid, B on phone",
    notes: [
      "Desktop: A's cards laid out as a grid. Studies, the main job, takes the wide left column; Accounts and Sync stack in a narrower right column.",
      "Phone: B. A segmented control (Studies · Accounts · Sync) shows one section at a time; the two Studies lists stack.",
    ],
  },
  C: {
    name: "Studies first",
    notes: [
      "The page is about the Repertoire: a searchable list where a tick means 'in my Repertoire'.",
      "The accounts and Sync shrink to one strip of pills at the top, each with its action.",
      "A Study marked not repertoire stays in place, faded, with a tag, so it is easy to undo.",
    ],
  },
};

function srcState(src: SyncSourceStatus | undefined) {
  if (!src || src.status === "never") return <span className="vd-muted">Not synced yet</span>;
  if (src.status === "failed") return <span className="ds-bad">⚠ Failed · retried on the next Sync</span>;
  return <span className="vd-good">✓ Up to date</span>;
}

function count(studies: OwnedStudy[] | null) {
  if (!studies) return null;
  const inRep = studies.filter((x) => !x.excluded).length;
  return { inRep, out: studies.length - inRep };
}

function StudiesState({ s }: { s: Settings }) {
  if (s.studiesError) return <div className="ds-empty bad">{s.studiesError}</div>;
  if (!s.studies) return <div className="ds-empty">Loading your Lichess studies…</div>;
  if (s.studies.length === 0) return <div className="ds-empty">You don't own any Lichess studies yet. <a className="vd-link">Create a Study on Lichess ↗</a></div>;
  return null;
}

function Switch({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return (
    <label className="ds-switch">
      <input type="checkbox" checked={on} onChange={onChange} />
      <span className="ds-switch-track" />
      {label}
    </label>
  );
}

// ---------- A: column of cards ----------

export function SetA({ s, phone, grid }: SetProps & { grid?: boolean }) {
  const { msg, stub } = useStub();
  const { linked, sync } = s;
  const c = count(s.studies);
  return (
    <div className={phone ? "ds-ph-pad" : grid ? "ds-pane" : "ds-pane narrow"}>
      <StubToast msg={msg} />
      {!phone && <h1 className="vd-h1" style={{ marginBottom: 18 }}>Settings</h1>}
      <div className={grid ? "ds-setgrid" : ""}>
      <div className={grid ? "ds-setgrid-side" : ""}>
      <section className="ds-card ds-sec">
        <h2>Accounts</h2>
        <div className="ds-acct">
          <span className="ds-acct-icon">♞</span>
          <div className="vd-grow"><div className="vd-strong">{linked.lichessUser.username}</div><div className="vd-muted">Lichess · your Repertoire comes from the Studies you own here</div></div>
          <button className="vd-btn" onClick={() => stub("sign out")}>Sign out</button>
        </div>
        <div className="ds-acct">
          <span className="ds-acct-icon cc">♟</span>
          <div className="vd-grow"><div className="vd-strong">{linked.chessComUsername}</div><div className="vd-muted">Linked Chess.com account · your games come from here</div></div>
          <button className="vd-btn" onClick={() => stub("let you change the linked Chess.com account")}>Change</button>
        </div>
      </section>

      <section className="ds-card ds-sec">
        <div className="ds-card-head">
          <h2>Sync</h2>
          <button className="vd-btn primary" onClick={sync.startSync} disabled={sync.syncing}>{sync.syncing ? "Syncing…" : "⟳ Sync now"}</button>
        </div>
        <div className={`ds-syncgrid ${phone || grid ? "ph" : ""}`}>
          <div><span className="vd-eyebrow">Last Sync</span><b>{sync.syncing ? "Running…" : lastSynced(sync)}</b></div>
          <div><span className="vd-eyebrow">Games</span><b className="vd-num">{sync.cachedGames?.toLocaleString() ?? "—"}</b></div>
          <div><span className="vd-eyebrow">Chess.com</span>{srcState(sync.syncStatus?.sources.chess_com)}</div>
          <div><span className="vd-eyebrow">Lichess</span>{srcState(sync.syncStatus?.sources.lichess)}</div>
        </div>
        {sync.syncError && <div className="ds-empty bad" style={{ marginTop: 10 }}>{sync.syncError}</div>}
        <p className="vd-muted" style={{ margin: "10px 0 0" }}>A Sync also runs when you open the app and the last one is stale.</p>
      </section>
      </div>

      <section className="ds-card ds-sec">
        <div className="ds-card-head"><h2>Studies</h2>{c && <span className="vd-muted">{c.inRep} in Repertoire · {c.out} not repertoire</span>}</div>
        <p className="vd-muted" style={{ marginTop: 0 }}>Every Study you own on Lichess is part of your Repertoire. Mark scratch or unrelated ones "not repertoire" so they don't create Recall Gaps.</p>
        <StudiesState s={s} />
        {s.studies && s.studies.length > 0 && (
          <ul className="ds-studies">
            {s.studies.map((st) => (
              <li key={st.id} className={st.excluded ? "out" : ""}>
                <div className="vd-grow"><div className="vd-strong">{st.opening_name}</div>{st.name !== st.opening_name && <div className="vd-muted">{st.name}</div>}</div>
                <Switch on={st.excluded} onChange={() => s.toggle(st.id)} label="Not repertoire" />
              </li>
            ))}
          </ul>
        )}
      </section>
      </div>
    </div>
  );
}

// ---------- D: the pick. Desktop is A's cards in a grid (Studies left, Accounts and Sync right); phone is B ----------

export function SetD({ s, phone }: SetProps) {
  return phone ? <SetB s={s} phone /> : <SetA s={s} phone={false} grid />;
}

// ---------- B: sections behind a sub-nav ----------

type Sec = "studies" | "accounts" | "sync";

export function SetB({ s, phone }: SetProps) {
  const [sec, setSec] = useState<Sec>("studies");
  const { msg, stub } = useStub();
  const { linked, sync } = s;
  const c = count(s.studies);
  const failed = sync.syncStatus && (sync.syncStatus.sources.chess_com.status === "failed" || sync.syncStatus.sources.lichess.status === "failed");
  const items: { key: Sec; label: string; hint: React.ReactNode }[] = [
    { key: "studies", label: "Studies", hint: c ? `${c.inRep} in Repertoire` : "…" },
    { key: "accounts", label: "Accounts", hint: linked.chessComUsername },
    { key: "sync", label: "Sync", hint: failed ? <span className="ds-bad">⚠ Partial</span> : lastSynced(sync) },
  ];

  const studyCol = (title: string, rows: OwnedStudy[], out: boolean) => (
    <div className={`ds-col ${out ? "out" : ""}`}>
      <div className="ds-card-head"><b>{title}</b><span className="vd-count ds-plain">{rows.length}</span></div>
      {rows.length === 0 && <div className="ds-colempty">{out ? "None: every Study you own counts." : "No Study is in your Repertoire: nothing creates Recall Gaps."}</div>}
      {rows.map((st) => (
        <div key={st.id} className="ds-colrow">
          <div className="vd-grow"><div className="vd-strong">{st.opening_name}</div>{st.name !== st.opening_name && <div className="vd-muted">{st.name}</div>}</div>
          <button className="vd-btn" onClick={() => s.toggle(st.id)}>{out ? "← Back to Repertoire" : "Not repertoire →"}</button>
        </div>
      ))}
    </div>
  );

  const body = (
    <>
      {sec === "studies" && (
        <>
          <p className="vd-muted" style={{ margin: "8px 0 14px" }}>Every Study you own on Lichess is in your Repertoire unless you move it out. Studies out of the Repertoire never create Recall Gaps.</p>
          <StudiesState s={s} />
          {s.studies && s.studies.length > 0 && (
            <div className={`ds-cols ${phone ? "ph" : ""}`}>
              {studyCol("In Repertoire", s.studies.filter((x) => !x.excluded), false)}
              {studyCol("Not repertoire", s.studies.filter((x) => x.excluded), true)}
            </div>
          )}
        </>
      )}
      {sec === "accounts" && (
        <div className="vd-list">
          <div className="ds-card ds-acct big">
            <span className="ds-acct-icon">♞</span>
            <div className="vd-grow"><div className="vd-eyebrow">Lichess · signed in</div><div className="ds-big">{linked.lichessUser.username}</div><div className="vd-muted">Your Repertoire, "not repertoire" list and Drill Attempts belong to this account.</div></div>
            <button className="vd-btn" onClick={() => stub("sign out")}>Sign out</button>
          </div>
          <div className="ds-card ds-acct big">
            <span className="ds-acct-icon cc">♟</span>
            <div className="vd-grow"><div className="vd-eyebrow">Linked Chess.com account</div><div className="ds-big">{linked.chessComUsername}</div><div className="vd-muted">Changing it keeps your Repertoire; the next Sync fetches the new account's games.</div></div>
            <button className="vd-btn" onClick={() => stub("let you change the linked Chess.com account")}>Change</button>
          </div>
        </div>
      )}
      {sec === "sync" && (
        <div className="ds-card">
          <div className="ds-syncbig">
            <div><div className="vd-eyebrow">Last Sync</div><div className="ds-big">{sync.syncing ? "Running…" : lastSynced(sync)}</div><div className="vd-muted">{sync.cachedGames?.toLocaleString() ?? "—"} games from {linked.chessComUsername}</div></div>
            <button className="vd-btn primary big" onClick={sync.startSync} disabled={sync.syncing}>{sync.syncing ? "Syncing…" : "⟳ Sync now"}</button>
          </div>
          {sync.syncStatus?.progress && sync.syncing && <div className="vd-muted">{sync.syncStatus.progress}</div>}
          <div className="ds-srcs">
            <div><b>Chess.com games</b>{srcState(sync.syncStatus?.sources.chess_com)}</div>
            <div><b>Lichess Repertoire</b>{srcState(sync.syncStatus?.sources.lichess)}</div>
          </div>
          {sync.syncError && <div className="ds-empty bad">{sync.syncError}</div>}
        </div>
      )}
    </>
  );

  if (phone) {
    return (
      <div className="ds-ph-pad">
        <StubToast msg={msg} />
        <div className="vd-tabs" style={{ display: "flex" }}>
          {items.map((i) => <button key={i.key} className={sec === i.key ? "on" : ""} style={{ flex: 1, justifyContent: "center" }} onClick={() => setSec(i.key)}>{i.label}</button>)}
        </div>
        {body}
      </div>
    );
  }
  return (
    <div className="ds-pane">
      <StubToast msg={msg} />
      <h1 className="vd-h1" style={{ marginBottom: 18 }}>Settings</h1>
      <div className="ds-subnav-wrap">
        <nav className="ds-subnav">
          {items.map((i) => (
            <a key={i.key} className={sec === i.key ? "on" : ""} onClick={() => setSec(i.key)}>
              <b>{i.label}</b><span className="vd-muted">{i.hint}</span>
            </a>
          ))}
        </nav>
        <div className="vd-grow">{body}</div>
      </div>
    </div>
  );
}

// ---------- C: Studies first ----------

export function SetC({ s, phone }: SetProps) {
  const [q, setQ] = useState("");
  const { msg, stub } = useStub();
  const { linked, sync } = s;
  const c = count(s.studies);
  const shown = s.studies?.filter((st) => `${st.name} ${st.opening_name}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className={phone ? "ds-ph-pad" : "ds-pane narrow"}>
      <StubToast msg={msg} />
      <div className={`ds-strip ${phone ? "ph" : ""}`}>
        <span className="ds-spill"><span className="ds-acct-icon sm">♞</span><b>{linked.lichessUser.username}</b><button className="vd-link" onClick={() => stub("sign out")}>Sign out</button></span>
        <span className="ds-spill"><span className="ds-acct-icon sm cc">♟</span><b>{linked.chessComUsername}</b><button className="vd-link" onClick={() => stub("let you change the linked Chess.com account")}>Change</button></span>
        <span className="ds-spill"><span>{sync.syncing ? "Syncing…" : <>Synced {lastSynced(sync)} · {sync.cachedGames?.toLocaleString() ?? "—"} games</>}</span><button className="vd-link" onClick={sync.startSync} disabled={sync.syncing}>Sync now</button></span>
      </div>

      <div className="vd-eyebrow" style={{ marginTop: phone ? 14 : 22 }}>Settings</div>
      <h1 className={`vd-h1 ${phone ? "" : ""}`} style={{ fontSize: phone ? 22 : undefined }}>Your Repertoire</h1>
      <p className="vd-muted" style={{ margin: "6px 0 14px" }}>
        {c ? <><b className="ds-ink">{c.inRep} of {c.inRep + c.out}</b> Lichess studies you own are in your Repertoire. </> : null}
        Untick scratch or unrelated studies so they don't create Recall Gaps.
      </p>
      <input className="ds-search" placeholder="Search studies" value={q} onChange={(e) => setQ(e.target.value)} />
      <StudiesState s={s} />
      {shown && shown.length > 0 && (
        <div className="vd-list" style={{ marginTop: 10 }}>
          {shown.map((st) => (
            <label key={st.id} className={`vd-gap ds-trow ${st.excluded ? "out" : ""}`}>
              <input type="checkbox" className="ds-tick" checked={!st.excluded} onChange={() => s.toggle(st.id)} />
              <span className="vd-grow">
                <span className="vd-strong">{st.opening_name}</span> {st.excluded && <span className="vd-tag vd-tag-closed">Not repertoire</span>}
                {st.name !== st.opening_name && <span className="vd-muted" style={{ display: "block" }}>{st.name}</span>}
              </span>
              {!phone && <a className="vd-link vd-muted" onClick={(e) => e.preventDefault()}>Open on Lichess ↗</a>}
            </label>
          ))}
        </div>
      )}
      {shown && shown.length === 0 && s.studies && s.studies.length > 0 && <div className="ds-empty">No study matches "{q}".</div>}
      {sync.syncError && <div className="ds-empty bad">{sync.syncError}</div>}
    </div>
  );
}
