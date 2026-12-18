# Free hosting and database options

Research for issue #173 (map: #172). All facts checked against the vendors' own pricing and docs pages on **2026-12-18**. Free tiers change often; re-check the linked page before acting on any number here.

## The short answer

| Rank | Host + storage | Code change | Can a running Sync be cut off? |
| ---- | -------------- | ----------- | ------------------------------ |
| 1 | **Railway Free + SQLite on a Railway volume** | None to storage (point `db_path` at the volume) | Only by a redeploy, the $5 running out, or a platform restart. Railway sleeps on *outbound* silence, and a Sync is outbound traffic to Chess.com, so it keeps itself awake even with the browser closed. |
| 2 | **Render Free + Turso (libSQL)** | Storage modules move to `libsql` (no `row_factory`) | Yes, if no request arrives for 15 min (a locked phone stops polling), on any redeploy, and Render "might restart a Free web service at any time". A few-minute Sync with the page open is normally fine. |
| 3 | **Fly.io Free plan (card on file) + SQLite on a Fly volume** | None to storage | Only by a redeploy if the Machine runs always-on. Not strictly $0-proof: a card is needed, and going over $5 bills the whole month. |
| Fallback | **Oracle Cloud Always Free (Ampere A1) VM + SQLite on disk** | None | Only by you. The risks are reclaim of an idle instance, and running the box yourself. |

**Surprises that change the map's assumptions**

- **A free host can keep a background Sync alive, and it doesn't need a hosted database.** Railway's Free plan went up to $5/month with no card on 2026-12-04, and it includes a persistent 0.5 GB volume. The 11 MB SQLite file fits, so the "storage code changing" assumption of #172 is no longer forced.
- **Koyeb is out.** New sign-ups have had to take a paid plan ($29/month Pro) since February 2026, after Koyeb agreed to join Mistral AI.
- **Fly.io has a free plan again**, but it needs a card, and without one Machines are stopped after 5 minutes of runtime.
- **Turso still works but is in flux.** Supabase agreed to acquire Turso on 2026-10-02. The docs still say free-plan databases are **archived after 10 days of inactivity**. Turso's recommended Python client has also moved from `libsql` to `pyturso`/`turso.sync`, and `libsql` doesn't implement `row_factory`, which `game_cache.py` relies on.

## What the code does (relevant parts)

- `POST /api/sync` (`backend/main.py`) calls `SyncRun.start()`, which runs `asyncio.create_task(...)` in the web process (`backend/sync.py`) and returns at once. The Sync lives in process memory, so **anything that stops or restarts the process kills it**, including a sleep, a redeploy or a host restart. Per-User state in `users.py` is also in memory and is lost the same way.
- Storage opens a new `sqlite3.connect(db_path)` per method, with 19 call sites across `game_cache.py`, `sync.py` (`RepertoireSyncLog`), `exclusions.py` and `drill_attempts.py`. `get_cached_games` and `get_sync_status` set `conn.row_factory = sqlite3.Row`.
- `GameCache.save_games` does one `INSERT OR REPLACE` per game in one transaction. The local DB has 2,318 games across 7 tables (2,732 pages of 4 KB, about 11 MB).
- These calls are synchronous and made from `async` code. Against a local file that costs microseconds. Against a remote database each call is a network round trip that **blocks the event loop**, so polls stall while a Sync writes. A remote-DB option should move these calls to a thread (`asyncio.to_thread`) or batch them.

## 1. Web hosts

### Railway: Free plan (recommended)

Source: [Free plan](https://docs.railway.com/pricing/free-plan), [changelog 2026-12-04](https://railway.com/changelog/2026-12-04-free-plan-5-dollars), [App sleeping](https://docs.railway.com/reference/app-sleeping), [Volumes](https://docs.railway.com/reference/volumes), [Free trial](https://docs.railway.com/reference/pricing/free-trial), [Pricing](https://railway.com/pricing), [GitHub autodeploys](https://docs.railway.com/guides/github-autodeploys).

- **Price:** "$0/month with $5 of monthly usage credits. No credit card required." The $5 was raised from $1 on 2026-12-04 ("with no credit card required"). Some older Railway pages still say $1.
- **Resources:** 1 project, up to 3 services, each up to 1 vCPU and 0.5 GB RAM, 1 GB ephemeral storage, **1 volume (0.5 GB)**, 1 bucket (10 GB). No region choice and no custom domains, which this project doesn't need. No cron jobs.
- **Billing:** "Railway charges per-second for the CPU, memory, and disk your services actually use", per minute while awake. As a rough estimate, a FastAPI process at about 150 MB RAM awake all month is about $1.50 of RAM at $10/GB-month, plus a little CPU, and the 0.5 GB volume is a few cents. That fits in $5 with room to spare, and sleep lowers it further. "When the $5 runs out, your services stop until the next billing cycle." Volumes are kept.
- **Sleep:** "Inactivity is based on the detection of any outbound packets. Once a service stops sending packets it is considered inactive after 5 minutes", so sleep lands 5 to 10 minutes after the last outbound traffic. Responses to inbound requests count as outbound. A service wakes on inbound internet traffic. "The first request sent to a slept service may return a 502 Bad Gateway response." No cold-start time is published.
- **Background Sync:** this is the decisive point. A Sync makes outbound HTTPS calls to Chess.com for every month, so **the service can't sleep while a Sync runs, whether or not the browser is polling**. The remaining ways to cut a Sync off are a redeploy (Railway notes "a small amount of downtime when re-deploying a service that has a volume attached"), the $5 running out, or a rare platform event. The docs say nothing about in-flight work at sleep, but a Sync never lets the service go idle.
- **Disk:** the volume persists across deploys. "Replicas cannot be used with volumes", which is fine for one instance. The Free-plan default size is 0.5 GB. The docs don't say whether backups are available on Free, so plan your own copy of the DB file (Drill Attempts can't be rebuilt).
- **Builds:** "Service builds are free" with no build-minute limit listed. The image size limit is 4 GB.
- **Auto-deploy:** pushes to the linked branch deploy, and a **"Wait for CI"** toggle holds the deploy until GitHub Actions pass.
- **Gotchas:**
  - New accounts start on a 30-day **Trial**. "Railway deletes stateful volumes created by Trial accounts 30 days after the expiration of your credits." Moving to Free is manual: "Switch to the Free plan from the Plans page … then redeploy." **Create the volume and copy the DB in only after switching to Free**, or check that the volume survived the switch.
  - Trial verification goes through your GitHub account's age and activity, is automated, and has no appeal.
  - The plan is 2 weeks old at $5. It could shrink again, as the $1 era shows.

### Render: Free web service

Source: [Free instances](https://render.com/docs/free), [Pricing](https://render.com/pricing), [Deploys](https://render.com/docs/deploys).

- **Specs:** 0.1 CPU / 512 MB RAM. 750 free instance hours per workspace per month (one service running all month uses about 744). 500 build pipeline minutes per month on Hobby. 5 GB bandwidth per month.
- **Sleep:** spins down after "15 minutes without receiving any inbound traffic". Only inbound traffic counts: "both HTTP requests and WebSocket messages". Spin-up "takes about one minute."
- **Disk:** none. Free services "cannot" use a persistent disk, and the filesystem is "lost every time the service redeploys, restarts, or" spins down. So **Render needs a hosted database**.
- **Restarts:** "Render might restart a Free web service at any time."
- **Background Sync:** outbound calls to Chess.com do **not** keep it up. Polling does, since every `GET /api/sync` resets the 15-minute clock. With the page open, a Sync of a few minutes finishes. If the phone locks and Safari stops polling, a Sync has about 15 minutes before spin-down kills it. A redeploy sends SIGTERM to the old instance 60 s after the new one is live, then SIGKILL after the shutdown delay (default 30 s, max 300 s). A random free-tier restart can kill it at any point.
- **Auto-deploy:** an "After CI checks pass" trigger deploys only when all GitHub checks on the commit pass.
- **Free Postgres:** "expire[s] 30 days after creation." Not usable.

### Fly.io: Free plan (needs a card)

Source: [Free plan](https://docs.fly.io/about/free-plan), [Pricing](https://docs.fly.io/about/pricing).

- New accounts get $1 of credit with no card, which "expires after 7 days". **Without a card, Fly stops each Machine after "5 minutes of continuous runtime, even if it's busy"**, which rules out a Sync. With a card you get $5 of usage each month, up to 3 Machines and 5 GB volumes.
- **Cost:** a `shared-cpu-1x` costs $2.19/month at 256 MB or $3.69/month at 512 MB (iad/ewr), and volumes cost $0.15/GB-month. An always-on Machine (autostop off) with a 1 GB volume fits in $5, and SQLite stays as it is.
- **Risk:** once the $5 is used up, the org moves to the Developer plan and "the whole month's usage is billed at standard rates from the first cent". That's a real charge if something misconfigured scales up. The cost is only $0 as long as you stay under $5.

### Koyeb: not available to new users

Source: [Koyeb joining Mistral AI (FAQ)](https://www.koyeb.com/blog/koyeb-is-joining-mistral-ai-to-build-the-future-of-ai-infrastructure), [Pricing](https://www.koyeb.com/pricing), [Instances](https://www.koyeb.com/docs/reference/instances).

- New users "need a valid payment method and must subscribe to one of our paid plans to get started" (Pro, $29/month plus compute). The pricing page lists no free compute plan.
- The docs still describe the Free Instance (512 MB, 0.1 vCPU, 2 GB SSD, Frankfurt or Washington, one per org, scales to zero after 1 hour without traffic, no volumes), but you can only reach it through a paid plan. **Not $0.**

## 2. Free hosted databases

### Turso (libSQL): works, with caveats

Source: [Pricing](https://turso.tech/pricing), [Usage and billing](https://docs.turso.tech/help/usage-and-billing), [group unarchive](https://docs.turso.tech/cli/group/unarchive), [Python quickstart](https://docs.turso.tech/sdk/python/quickstart), [Python reference](https://docs.turso.tech/sdk/python/reference), [libsql-python API](https://github.com/tursodatabase/libsql-python/blob/main/docs/api.md), [Embedded replicas](https://docs.turso.tech/features/embedded-replicas/introduction), [Turso is joining Supabase](https://turso.tech/blog/turso-is-joining-supabase).

- **Free plan:** 100 databases, 5 GB storage, 500 M rows read and 10 M rows written per month, 3 GB of syncs per month, 1-day point-in-time restore, "no credit card required". Over quota, queries fail with `BLOCKED`.
- **Against our use:** these limits are far above it. A full re-Sync writes about 2.3 k rows. Reads count *rows scanned*, so full-table reads like `get_cached_games` (about 2.3 k per call) and unindexed `count(*)` add up. Even 1,000 such calls a month come to about 2–5 M reads out of 500 M. Storage is 11 MB of 5 GB.
- **Idle:** the CLI docs say "Databases get archived after 10 days of inactivity for users on a free plan", and you unarchive with `turso group unarchive`. A 2025 Turso post said free databases would "stay responsive at all times", but the archive rule is still in the docs. **Treat a 10-day gap without use as a possible outage** until it's tested.
- **Python client:** Turso now recommends `pyturso` (a `sqlite3`-style drop-in for local files, with `turso.sync` push/pull) and `turso_serverless` (DB-API over HTTP). `libsql` does remote access and embedded replicas (`libsql.connect("local.db", sync_url=..., auth_token=...)`, then `conn.sync()`). Its API docs list **`row_factory` as unimplemented**, so the two `sqlite3.Row` call sites need `cursor.description`-based dicts. `executemany`, `with conn:` and `cursor.description` are implemented. `sqlite3.OperationalError` and friends aren't the same classes.
- **Embedded replica on an ephemeral host:** reads come from the local file and writes go to the remote primary ("NOT written to the local file first"), with read-your-writes on the same replica. On Render, the file is lost on every spin-down, so each cold start pulls the full replica again (about 11 MB of the 3 GB monthly sync allowance, which is fine). "Do not open the local database while the embedded replica is syncing" also matters, given that the code opens a connection per call.
- **Latency:** Render and Turso both run in AWS-adjacent US-East and EU regions. Put both in the same region (e.g. Render Virginia with Turso `aws-us-east-1`) and each statement is a round trip of a few ms. Remote mode with one round trip per `INSERT` is fine at 2 k rows, but use `executemany`/batches anyway, and keep the calls off the event loop.
- **Corporate:** Supabase agreed to acquire Turso (announced 2026-10-02). Turso says "Your databases, APIs, and workflows continue as they do today". Nothing was said about free-plan terms or libSQL's future.

### Neon Postgres

Source: [Pricing](https://neon.com/pricing).

- Free: 1 GB per project, 100 CU-hours per project per month, and compute "suspends after 5 minutes of inactivity" (always on for Free). It wakes "within a few hundred milliseconds". No card. A usable free tier.
- **Cost to us:** a move to Postgres means rewriting SQL (`INSERT OR REPLACE`, SQLite types, `sqlite_sequence`) and a new driver (`psycopg`), and the data migration is a dump and transform instead of a file copy. More work than Turso, but no archive rule.

### Supabase Postgres

Source: [Pricing](https://supabase.com/pricing).

- Free: 500 MB per project, 2 active projects, "Free projects are paused after 1 week of inactivity", 5 GB egress, **no automatic backups**. The pause after a week of non-use is a worse fit than Neon for an app used now and then. Same Postgres port cost as Neon.

## 3. Fallback: a free VM

### Oracle Cloud Always Free

Source: [Always Free resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm), [Free Tier FAQ](https://www.oracle.com/cloud/free/faq/).

- **Free:** 2 × `VM.Standard.E2.1.Micro` (AMD), or Ampere A1 up to the equivalent of 2 OCPUs and 12 GB RAM, plus 200 GB block storage in total. Always Free resources must be in your **home region**.
- **Card:** a credit or debit card is needed for identity verification (no prepaid or virtual cards). It isn't charged unless you upgrade.
- **Gotchas:**
  - "Idle Always Free compute instances may be reclaimed by Oracle" if, over 7 days, 95th-percentile CPU < 20%, network < 20% and (A1 only) memory < 20%. A personal app is idle almost all the time. The usual way to avoid this is upgrading to Pay As You Go, which keeps Always Free resources free but puts a card on a billable account.
  - "Out of host capacity" errors when creating A1 instances in busy home regions.
  - Some special trial offers suspend the account when the trial ends instead of moving it to Always Free.
  - You own the OS, TLS (e.g. Caddy), deploys (a GitHub Action over SSH) and backups. There's no free subdomain beyond the IP, so you'd need a free DNS name.
- **Sync:** never cut off, except when you restart it.

### Google Cloud e2-micro

Source: [Free features](https://docs.cloud.google.com/free/docs/free-cloud-features), [VPC network pricing](https://cloud.google.com/vpc/network-pricing).

- **Free:** 1 non-preemptible `e2-micro` (2 shared vCPU, 1 GB) in us-west1, us-central1 or us-east1, 30 GB-months of standard disk, and 1 GB egress per month from North America. A billing account with a card is required.
- **Gotcha:** external IPv4 addresses on VMs are billed at $0.005/hour (about $3.65/month), and the free-tier list doesn't include them. **So it's probably not $0** unless you reach it without a public IPv4 (e.g. through a Cloudflare Tunnel). The 1 GB egress cap is tight if Sync traffic or page loads grow, and anything over it is billed.

## Ranked recommendation, with risks

1. **Railway Free + SQLite on a 0.5 GB volume.** Fewest changes: no storage rewrite, the data carries over as a file copy, "Wait for CI" auto-deploy, no card.
   - *Sync cut off by:* a redeploy mid-Sync, the $5 running out (stops all services until next month), or a platform restart. **Not** by the browser going away, because outbound traffic to Chess.com keeps it awake.
   - *Other risks:* the trial-volume deletion rule (switch to Free before creating the volume), no published backup on Free (keep your own copy of the DB), a $5 plan only two weeks old, the first request after sleep may 502, and no region choice.
2. **Render Free + Turso Free.** The map's original plan. Both are $0 with no card.
   - *Sync cut off by:* 15 minutes with no inbound request (locked phone, closed tab), any redeploy (SIGTERM 60 s after the new instance is up), and "restart at any time".
   - *Other risks:* Turso's 10-day archive rule, the move to `libsql`/`pyturso` with no `row_factory`, blocking remote calls on the event loop, the Supabase acquisition's unknown effect on the free plan, and a cold start of about 1 minute plus a replica pull.
3. **Fly.io Free (card) + SQLite on a volume.** Always-on, no code change.
   - *Sync cut off by:* redeploys only.
   - *Risk:* card required, and going over $5 bills the whole month from the first cent.
4. **Oracle Always Free A1 VM.** The most compute, and a Sync is never cut off. *Risks:* idle reclaim, card for verification, capacity errors, and all ops (TLS, deploys, backups, DNS) are yours. GCP e2-micro ranks below it because of the external-IP charge.

Not viable at $0: Koyeb (paid plan required for new users), Render Postgres (expires after 30 days), Fly without a card (Machines stopped after 5 minutes).
