import asyncio
from datetime import datetime

from chess_com import ChessComAccountNotFoundError
from game_cache import GameCache
from pipeline import RepertoireAnalysisPipeline, RepertoireSource
from recall_gaps import RecallFilters
from repertoire import RepertoireBuilder
from sources import CacheGameSource
from sync import (
    ChessComSync,
    GamesSyncResult,
    GapChanges,
    RepertoireSyncLog,
    Sync,
    gap_changes,
)

ARCHIVES = "https://api.chess.com/pub/player/magnus/games/{}/{:02d}"


def game(url, moves=("e4",), date=1):
    return {
        "url": url,
        "date": date,
        "white": "magnus",
        "black": "hikaru",
        "moves": list(moves),
    }


class FakeChessCom:
    """A Chess.com account whose months can be made to fail."""

    def __init__(self, months):
        self.months = {month: list(games) for month, games in months.items()}
        self.failing = set()
        self.fetched = []

    async def __aenter__(self):
        return self

    async def __aexit__(self, *exc):
        pass

    async def get_archives(self, username):
        return [ARCHIVES.format(*month) for month in sorted(self.months)]

    async def get_all_games_for_month(self, username, year, month):
        self.fetched.append((year, month))
        if (year, month) in self.failing:
            raise RuntimeError("Chess.com is down")
        return [
            g if isinstance(g, dict) else game(g) for g in self.months[(year, month)]
        ]


def chess_com_sync(tmp_path, account, now=datetime(2024, 3, 15)):
    cache = GameCache(tmp_path / "games.db")
    return cache, ChessComSync(cache, client=lambda: account, now=lambda: now)


def sync_games(games_sync, on_month=lambda year, month, number, total: None):
    return asyncio.run(games_sync.sync("magnus", on_month))


def test_the_first_sync_fetches_every_month(tmp_path):
    account = FakeChessCom({(2024, 1): ["a"], (2024, 2): ["b", "c"], (2024, 3): ["d"]})
    cache, games_sync = chess_com_sync(tmp_path, account)

    result = sync_games(games_sync)

    assert result == GamesSyncResult(new_games=4, failed_months=[])
    assert cache.count_games("magnus") == 4


def test_progress_names_each_month_being_fetched_and_counts_them(tmp_path):
    account = FakeChessCom({(2023, 4): ["a"], (2023, 5): ["b"]})
    _, games_sync = chess_com_sync(tmp_path, account)
    seen = []

    sync_games(games_sync, lambda *month: seen.append(month))

    assert seen == [(2023, 4, 1, 2), (2023, 5, 2, 2)]


def test_a_later_sync_refetches_only_from_the_month_of_the_last_sync(tmp_path):
    account = FakeChessCom({(2024, 1): ["a"], (2024, 2): ["b"]})
    _, games_sync = chess_com_sync(tmp_path, account, now=datetime(2024, 2, 20))
    sync_games(games_sync)
    account.fetched.clear()
    account.months[(2024, 2)].append("late february game")
    account.months[(2024, 3)] = ["march game"]
    _, games_sync = chess_com_sync(tmp_path, account, now=datetime(2024, 3, 2))

    result = sync_games(games_sync)

    assert account.fetched == [(2024, 2), (2024, 3)]
    assert result.new_games == 2


def test_a_sync_with_nothing_new_reports_no_new_games(tmp_path):
    account = FakeChessCom({(2024, 3): ["a"]})
    _, games_sync = chess_com_sync(tmp_path, account)
    sync_games(games_sync)

    assert sync_games(games_sync).new_games == 0


def test_a_failed_month_is_fetched_again_on_the_next_sync(tmp_path):
    account = FakeChessCom({(2023, 1): ["a"], (2023, 2): ["b"], (2024, 3): ["c"]})
    account.failing = {(2023, 1)}
    cache, games_sync = chess_com_sync(tmp_path, account)

    first = sync_games(games_sync)
    account.failing = set()
    account.fetched.clear()
    second = sync_games(games_sync)

    assert first.failed_months == [(2023, 1)]
    assert account.fetched == [(2023, 1), (2024, 3)]
    assert second == GamesSyncResult(new_games=1, failed_months=[])
    assert cache.count_games("magnus") == 3


def test_the_last_sync_time_does_not_advance_when_a_month_fails(tmp_path):
    account = FakeChessCom({(2024, 2): ["a"], (2024, 3): ["b"]})
    cache, games_sync = chess_com_sync(tmp_path, account)
    sync_games(games_sync)
    synced_at = cache.get_sync_status("magnus")["last_sync_at"]
    account.failing = {(2024, 3)}

    sync_games(games_sync)

    assert cache.get_sync_status("magnus")["last_sync_at"] == synced_at


def test_a_first_sync_with_a_failed_month_has_no_last_sync_time(tmp_path):
    account = FakeChessCom({(2024, 2): ["a"], (2024, 3): ["b"]})
    account.failing = {(2024, 2)}
    cache, games_sync = chess_com_sync(tmp_path, account)

    sync_games(games_sync)

    assert cache.get_sync_status("magnus")["last_sync_at"] is None
    assert cache.get_failed_months("magnus") == {(2024, 2)}


class InMemoryLog:
    """A RepertoireSyncLog that forgets everything on restart."""

    def __init__(self):
        self.last_success_at = None

    def last_success(self):
        return self.last_success_at

    def record_success(self, at):
        self.last_success_at = at


class Clock:
    """The one clock the pipeline and the Sync share; moved by hand."""

    def __init__(self, at=1000):
        self.at = at

    def __call__(self):
        return self.at


class ItalianStudy(RepertoireSource):
    """The user's Lichess Repertoire: 1. e4 e5 2. Nf3 as White, then whatever lines are added."""

    def __init__(self):
        self.lines = ["1. e4 e5 2. Nf3 *"]
        self.error = None
        self.fetches = 0
        self.on_fetch = lambda: None

    async def fetch_repertoire(self):
        self.fetches += 1
        self.on_fetch()
        if self.error:
            raise self.error
        builder = RepertoireBuilder()
        builder.add_study(
            "\n\n".join(self.lines) + "\n", "Italian Game", study_id="italian"
        )
        return builder.build()


class CountedGames(CacheGameSource):
    def __init__(self, cache):
        super().__init__(cache)
        self.reads = 0
        self.error = None

    async def games(self, username):
        self.reads += 1
        if self.error:
            raise self.error
        return await super().games(username)


# White plays Bc4 where the Repertoire has Nf3: one occurrence of a Recall Gap
MISS = ["e4", "e5", "Bc4"]
BOOK = ["e4", "e5", "Nf3"]


class World:
    """One user's Sync over the real pipeline, game cache and Chess.com sync."""

    def __init__(self, tmp_path, months=None, account=None, now=datetime(2024, 3, 15)):
        self.account = account or FakeChessCom(months or {})
        self.cache = GameCache(tmp_path / "games.db")
        self.clock = Clock()
        self.studies = ItalianStudy()
        self.games = CountedGames(self.cache)
        self.pipeline = RepertoireAnalysisPipeline(
            self.studies, self.games, clock=self.clock
        )
        self.games_sync = ChessComSync(
            self.cache, client=lambda: self.account, now=lambda: now
        )
        self.repertoire_log = InMemoryLog()

    def sync(self):
        return Sync(
            self.pipeline, self.games_sync, self.repertoire_log, clock=self.clock
        )

    def analyse(self):
        """Open the recall view, as the page does: the last analysis."""
        return asyncio.run(self.pipeline.recall_view("magnus", RecallFilters()))


def run(sync, account="magnus"):
    return asyncio.run(sync.run(account))


def test_a_sync_reports_new_games_and_reanalyses(tmp_path):
    world = World(
        tmp_path, {(2024, 3): [game("a", MISS), game("b", BOOK), game("c", BOOK)]}
    )
    world.analyse()

    result = run(world.sync())

    assert (result.games_changed, result.repertoire_changed, result.new_games) == (
        True,
        False,
        3,
    )
    assert world.games.reads == 2


def test_a_sync_that_changed_nothing_does_not_reanalyse(tmp_path):
    world = World(tmp_path, {(2024, 3): [game("a", MISS)]})
    run(world.sync())
    world.analyse()

    result = run(world.sync())

    assert (result.games_changed, result.repertoire_changed) == (False, False)
    assert world.games.reads == 1


def test_a_repertoire_change_is_reported(tmp_path):
    world = World(tmp_path)
    world.analyse()
    world.studies.lines.append("1. e4 c5 2. Nf3 *")
    world.clock.at += 60

    assert run(world.sync()).repertoire_changed


def test_a_repertoire_fetched_moments_ago_is_not_fetched_again(tmp_path):
    world = World(tmp_path)
    world.analyse()
    sync = world.sync()

    world.clock.at += 29
    run(sync)
    fetched_within_30_seconds = world.studies.fetches
    lichess = sync.status("magnus")["sources"]["lichess"]
    world.clock.at += 2
    run(sync)

    assert fetched_within_30_seconds == 1
    assert lichess == {"status": "ok", "last_success_at": 1029, "error": None}
    assert world.studies.fetches == 2


def test_each_source_records_its_own_last_success(tmp_path):
    world = World(tmp_path, {(2024, 3): [game("a")]})
    sync = world.sync()

    run(sync)

    status = sync.status("magnus")
    assert status["sources"]["chess_com"]["status"] == "ok"
    assert status["sources"]["chess_com"]["last_success_at"] is not None
    assert status["sources"]["lichess"] == {
        "status": "ok",
        "last_success_at": 1000,
        "error": None,
    }


def test_last_synced_is_the_older_of_the_two_sources(tmp_path):
    world = World(tmp_path, {(2024, 3): [game("a")]})
    sync = world.sync()

    world.clock.at = 4_000_000_000  # Lichess syncs after the game cache's real time
    assert sync.status("magnus")["last_synced_at"] is None
    run(sync)
    chess_com_synced_at = sync.status("magnus")["sources"]["chess_com"][
        "last_success_at"
    ]
    assert (
        sync.status("magnus")["last_synced_at"] == chess_com_synced_at < 4_000_000_000
    )


def test_a_failed_lichess_refresh_keeps_the_new_games(tmp_path):
    world = World(tmp_path, {(2024, 3): [game("a"), game("b")]})
    world.studies.error = RuntimeError("Lichess is down")
    sync = world.sync()

    result = run(sync)

    assert result.games_changed
    assert sync.status("magnus")["sources"]["lichess"] == {
        "status": "failed",
        "last_success_at": None,
        "error": "Lichess is down",
    }
    assert sync.status("magnus")["sources"]["chess_com"]["status"] == "ok"
    assert sync.status("magnus")["cached_games"] == 2


class ChessComDown(FakeChessCom):
    def __init__(self):
        super().__init__({})

    async def get_archives(self, username):
        raise RuntimeError("Chess.com is down")


def test_a_failed_chess_com_sync_keeps_the_repertoire_refresh(tmp_path):
    world = World(tmp_path, account=ChessComDown())
    world.analyse()
    world.studies.lines.append("1. e4 c5 2. Nf3 *")
    world.clock.at += 60
    sync = world.sync()

    result = run(sync)

    assert result.repertoire_changed and not result.games_changed
    assert sync.status("magnus")["sources"]["chess_com"]["status"] == "failed"
    assert sync.status("magnus")["sources"]["lichess"]["status"] == "ok"


class UnknownAccount(FakeChessCom):
    def __init__(self):
        super().__init__({})

    async def get_archives(self, username):
        raise ChessComAccountNotFoundError(username)


def test_a_sync_against_an_unknown_account_names_it(tmp_path):
    world = World(tmp_path, account=UnknownAccount())
    sync = world.sync()

    run(sync, "nobody")

    assert sync.status("nobody")["sources"]["chess_com"] == {
        "status": "failed",
        "last_success_at": None,
        "error": "No Chess.com account named 'nobody'",
    }
    assert sync.status("magnus")["sources"]["lichess"]["status"] == "ok"


def test_failed_months_mark_chess_com_failed_and_name_them(tmp_path):
    world = World(tmp_path, {(2023, 4): [game("a")], (2024, 3): [game("b")]})
    world.account.failing = {(2023, 4)}
    sync = world.sync()

    result = run(sync)

    chess_com = sync.status("magnus")["sources"]["chess_com"]
    assert result.games_changed
    assert chess_com["status"] == "failed"
    assert "2023-04" in chess_com["error"]


async def until_idle(sync, account):
    """Poll the account's status, as the page does, until its Sync is done."""
    while sync.status(account)["running"]:
        await asyncio.sleep(0)


class Watched(FakeChessCom):
    def __init__(self, months):
        super().__init__(months)
        self.sync = None
        self.progress = []

    async def get_all_games_for_month(self, username, year, month):
        status = self.sync.status("magnus")
        self.progress.append((status["progress"], status["month_progress"]))
        return await super().get_all_games_for_month(username, year, month)


def test_progress_names_the_month_being_fetched_of_how_many(tmp_path):
    account = Watched({(2023, 4): [game("a")], (2023, 5): [game("b")]})
    world = World(tmp_path, account=account)
    sync = account.sync = world.sync()

    async def started():
        sync.start("magnus")
        await until_idle(sync, "magnus")

    asyncio.run(started())

    assert account.progress == [
        (
            "Fetching games… 2023-04 (1/2)",
            {"month": "2023-04", "number": 1, "total": 2},
        ),
        (
            "Fetching games… 2023-05 (2/2)",
            {"month": "2023-05", "number": 2, "total": 2},
        ),
    ]
    assert sync.status("magnus")["progress"] is None
    assert sync.status("magnus")["month_progress"] is None
    assert sync.status("magnus")["running"] is False


def test_new_games_drop_the_last_analysis_before_the_lichess_refresh(tmp_path):
    world = World(tmp_path, {(2024, 3): [game("a", MISS)]})
    world.analyse()
    world.account.months[(2024, 3)].append(game("b", MISS))
    world.clock.at += 60
    last_analysis_when_fetched = []
    world.studies.on_fetch = lambda: last_analysis_when_fetched.append(
        world.pipeline.last_gap_statuses("magnus")
    )

    run(world.sync())

    assert last_analysis_when_fetched == [None]


def test_the_lichess_last_success_survives_a_restart(tmp_path):
    world = World(tmp_path)
    world.repertoire_log = RepertoireSyncLog(tmp_path / "app.db")
    run(world.sync())

    world.repertoire_log = RepertoireSyncLog(tmp_path / "app.db")
    restarted = world.sync()

    assert restarted.status("magnus")["sources"]["lichess"]["last_success_at"] == 1000


def test_a_sync_reports_what_changed_in_the_analysis(tmp_path):
    # Two Recall Gaps as White: Bc4 for 2. Nf3 (X) and Bb5 for 3. Bc4 (Y)
    miss_y = ["e4", "e5", "Nf3", "Nc6", "Bb5"]
    book_past_y = ["e4", "e5", "Nf3", "Nc6", "Bc4"]
    world = World(
        tmp_path,
        {
            (2024, 2): [
                game("x_missed", MISS, date=10),
                game("y_missed_x_in_book_once", miss_y, date=20),
                game("x_in_book_twice_closed", BOOK, date=30),
            ]
        },
    )
    world.studies.lines = ["1. e4 e5 2. Nf3 Nc6 3. Bc4 *", "1. e4 c5 2. Nf3 *"]
    run(world.sync())
    world.analyse()
    world.account.months[(2024, 3)] = [
        game("y_in_book_once", book_past_y, date=40),
        game("y_in_book_twice_closed", book_past_y, date=50),
        game("x_reopened", MISS, date=60),
        game("new_gap", ["e4", "c5", "Nc3"], date=70),
    ]
    sync = world.sync()

    result = run(sync)

    assert result.gaps == GapChanges(new=1, closed=1, reopened=1)
    assert sync.status("magnus")["result"] == {
        "games_changed": True,
        "repertoire_changed": False,
        "new_games": 4,
        "new_gaps": 1,
        "closed_gaps": 1,
        "reopened_gaps": 1,
    }


def test_without_a_last_analysis_only_the_new_games_are_reported(tmp_path):
    world = World(tmp_path, {(2024, 3): [game("a", MISS), game("b", MISS)]})

    result = run(world.sync())

    assert (result.new_games, result.gaps) == (2, GapChanges())
    assert world.games.reads == 0


def test_a_failed_analysis_leaves_the_gaps_out_of_the_diff(tmp_path):
    world = World(tmp_path, {(2024, 3): [game("a", MISS)]})
    run(world.sync())
    world.analyse()
    world.account.months[(2024, 3)].append(game("b", MISS))
    world.games.error = RuntimeError("Game cache unavailable")
    sync = world.sync()

    result = run(sync)

    assert result.new_games == 1 and result.gaps == GapChanges()
    assert sync.status("magnus")["sources"]["chess_com"]["status"] == "ok"


class Accounts(FakeChessCom):
    """Several Chess.com accounts; an account's Sync can be held at its archive listing."""

    def __init__(self, months_by_account):
        super().__init__({})
        self.accounts = {
            name: FakeChessCom(months) for name, months in months_by_account.items()
        }
        self.held: dict[str, asyncio.Event] = {}

    async def get_archives(self, username):
        if username in self.held:
            await self.held[username].wait()
        return await self.accounts[username].get_archives(username)

    async def get_all_games_for_month(self, username, year, month):
        self.fetched.append((username, year, month))
        return await self.accounts[username].get_all_games_for_month(
            username, year, month
        )


def test_a_start_for_another_account_runs_after_the_running_sync(tmp_path):
    accounts = Accounts(
        {
            "magnus": {(2024, 3): [game("a")]},
            "hikaru": {(2024, 3): [game("b"), game("c")]},
        }
    )
    world = World(tmp_path, account=accounts)
    sync = world.sync()

    async def scenario():
        accounts.held["magnus"] = asyncio.Event()
        sync.start("magnus")
        await asyncio.sleep(0)
        sync.start("hikaru")
        waiting = sync.status("hikaru")
        accounts.held["magnus"].set()
        await until_idle(sync, "magnus")
        magnus_done = sync.status("magnus")
        await until_idle(sync, "hikaru")
        return waiting, magnus_done

    waiting, magnus_done = asyncio.run(scenario())

    assert (waiting["running"], waiting["progress"]) == (
        True,
        "Waiting for another Sync…",
    )
    assert (waiting["result"], waiting["runs"]) == (None, 0)
    assert (magnus_done["result"]["new_games"], magnus_done["runs"]) == (1, 1)
    assert accounts.fetched == [("magnus", 2024, 3), ("hikaru", 2024, 3)]
    hikaru = sync.status("hikaru")
    assert (hikaru["result"]["new_games"], hikaru["runs"], hikaru["cached_games"]) == (
        2,
        1,
        2,
    )
    magnus = sync.status("magnus")
    assert (magnus["result"]["new_games"], magnus["runs"], magnus["cached_games"]) == (
        1,
        1,
        1,
    )


def test_another_accounts_status_has_its_own_chess_com_side_and_the_users_lichess_side(
    tmp_path,
):
    accounts = Accounts({"magnus": {(2024, 3): [game("a")]}, "hikaru": {}})
    world = World(tmp_path, account=accounts)
    sync = world.sync()

    run(sync, "magnus")

    hikaru = sync.status("hikaru")
    assert (hikaru["running"], hikaru["progress"], hikaru["result"]) == (
        False,
        None,
        None,
    )
    assert hikaru["sources"]["chess_com"] == {
        "status": "never",
        "error": None,
        "last_success_at": None,
    }
    assert (hikaru["cached_games"], hikaru["last_synced_at"]) == (0, None)
    assert hikaru["sources"]["lichess"] == {
        "status": "ok",
        "error": None,
        "last_success_at": 1000,
    }


def test_only_the_latest_start_for_another_account_waits_its_turn(tmp_path):
    accounts = Accounts({"magnus": {}, "hikaru": {}, "fabiano": {}})
    world = World(tmp_path, account=accounts)
    sync = world.sync()

    async def scenario():
        accounts.held["magnus"] = asyncio.Event()
        sync.start("magnus")
        await asyncio.sleep(0)
        sync.start("hikaru")
        sync.start("fabiano")
        sync.start("Magnus")
        sync.start("fabiano")
        hikaru_replaced = sync.status("hikaru")
        accounts.held["magnus"].set()
        await until_idle(sync, "fabiano")
        return hikaru_replaced

    hikaru_replaced = asyncio.run(scenario())

    assert hikaru_replaced["running"] is False
    assert [sync.status(name)["runs"] for name in ("magnus", "hikaru", "fabiano")] == [
        1,
        0,
        1,
    ]


def test_the_account_waiting_its_turn_still_runs_when_the_running_sync_breaks(tmp_path):
    accounts = Accounts(
        {"magnus": {(2024, 3): [game("a")]}, "hikaru": {(2024, 3): [game("b")]}}
    )
    world = World(tmp_path, account=accounts)
    sync = world.sync()
    invalidate_games = world.pipeline.invalidate_games
    breaks = [RuntimeError("Analysis unavailable")]

    def broken_once():
        if breaks:
            raise breaks.pop()
        invalidate_games()

    world.pipeline.invalidate_games = broken_once

    async def scenario():
        accounts.held["magnus"] = asyncio.Event()
        sync.start("magnus")
        await asyncio.sleep(0)
        sync.start("hikaru")
        accounts.held["magnus"].set()
        await until_idle(sync, "hikaru")

    asyncio.run(scenario())

    hikaru = sync.status("hikaru")
    assert (hikaru["runs"], hikaru["result"]["new_games"], hikaru["progress"]) == (
        1,
        1,
        None,
    )


def test_after_switching_account_and_back_a_sync_does_not_diff_against_the_other_account(
    tmp_path,
):
    accounts = Accounts({"magnus": {(2024, 3): [game("a", MISS)]}, "hikaru": {}})
    world = World(tmp_path, account=accounts)
    sync = world.sync()
    run(sync, "magnus")
    world.analyse()
    run(sync, "hikaru")
    asyncio.run(world.pipeline.recall_view("hikaru", RecallFilters()))
    accounts.accounts["magnus"].months[(2024, 3)].append(game("b", ["e4", "c5"]))

    result = run(sync, "magnus")

    assert (result.new_games, result.gaps) == (1, GapChanges())


def test_gap_changes_count_new_newly_closed_and_reopened_gaps():
    before = {"a": "open", "b": "open", "c": "closed", "d": "closed"}
    after = {
        "a": "open",
        "b": "closed",
        "c": "open",
        "d": "closed",
        "e": "open",
        "f": "open",
    }

    assert gap_changes(before, after) == GapChanges(new=2, closed=1, reopened=1)


def test_a_gap_that_disappears_is_not_counted():
    assert gap_changes({"a": "open"}, {}) == GapChanges()
