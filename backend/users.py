"""The app's Users, each identified by their Lichess token, kept between requests."""

import asyncio
import hashlib
import os
import time
from functools import cached_property

from chess_com import ChessComClient
from drill_attempts import DrillAttemptStore
from exclusions import ExclusionStore
from game_cache import get_game_cache
from lichess import LichessClient
from pipeline import RepertoireAnalysisPipeline
from sources import CacheGameSource, LichessRepertoireSource
from sync import ChessComSync, RepertoireSyncLog, Sync


def token_key(token: str) -> str:
    """So the token itself is never kept as a key."""
    return hashlib.sha256(token.encode()).hexdigest()


# So repeated page loads and duplicate frontend requests don't each hit the
# Lichess API, which rate-limits hard.
STUDIES_CACHE_TTL_SECONDS = 60
_studies_cache: dict[str, tuple[float, list[dict]]] = {}
_studies_locks: dict[str, asyncio.Lock] = {}


async def _list_studies_into_cache(token: str) -> list[dict]:
    account = await lichess_account(token)
    async with LichessClient(token=token) as client:
        studies = await client.get_user_studies(account["username"])

    _studies_cache[token_key(token)] = (time.monotonic(), studies)
    return studies


async def fetch_studies_cached(token: str) -> list[dict]:
    """Concurrent callers for the same token share a single upstream request."""
    key = token_key(token)

    async with _studies_locks.setdefault(key, asyncio.Lock()):
        cached = _studies_cache.get(key)
        if cached and time.monotonic() - cached[0] < STUDIES_CACHE_TTL_SECONDS:
            return cached[1]

        return await _list_studies_into_cache(token)


async def fetch_studies_afresh(token: str) -> list[dict]:
    """So new studies join the Repertoire being built; the cache then holds this listing."""
    async with _studies_locks.setdefault(token_key(token), asyncio.Lock()):
        return await _list_studies_into_cache(token)


class User:
    def __init__(
        self,
        key: str,
        account: str,
        pipeline: RepertoireAnalysisPipeline,
        games_sync: ChessComSync,
        exclusions: ExclusionStore,
        drill_attempts: DrillAttemptStore,
    ):
        """
        `key` is the token key. `account` is the Lichess account (lowercase)
        that exclusions, Drill Attempts and the Lichess Sync are kept under,
        so a new token for the same account finds them. `pipeline` reads
        `exclusions` and `drill_attempts`, and its clock is the Sync's too.
        """
        self.key = key
        self.account = account
        self.pipeline = pipeline
        self.games_sync = games_sync
        self.exclusions = exclusions
        self.drill_attempts = drill_attempts

    @cached_property
    def sync(self) -> Sync:
        """Made on first use, because its log opens the database."""
        return Sync(
            self.pipeline,
            self.games_sync,
            RepertoireSyncLog(user=self.account),
            self.pipeline.clock,
        )


_users: dict[str, User] = {}
# Lichess's account JSON, asked of Lichess once per token key
_accounts: dict[str, dict] = {}


class AccountNotAllowed(Exception):
    """The token's Lichess account is not one `ALLOWED_LICHESS_USERS` names."""


def _allowed_accounts() -> set[str] | None:
    """Lowercase. None, when the variable is unset or empty, allows every account."""
    names = {
        name.strip().lower()
        for name in os.getenv("ALLOWED_LICHESS_USERS", "").split(",")
        if name.strip()
    }
    return names or None


async def lichess_account(token: str) -> dict:
    """
    Lichess's JSON for the token's account. Every request that learns whose a
    token is comes here, so an account `ALLOWED_LICHESS_USERS` doesn't name
    raises AccountNotAllowed. Lichess refusing the token raises its
    HTTPStatusError.
    """
    key = token_key(token)
    if key not in _accounts:
        async with LichessClient(token=token) as client:
            _accounts[key] = await client.get_account()
    account = _accounts[key]
    allowed = _allowed_accounts()
    if allowed is not None and account["username"].lower() not in allowed:
        raise AccountNotAllowed()
    return account


async def account_for(token: str) -> str:
    """Lowercase. See `lichess_account` for what it raises."""
    return (await lichess_account(token))["username"].lower()


async def user_for(token: str) -> User:
    """Made on the User's first request, when Lichess is asked whose token it is."""
    key = token_key(token)
    if key not in _users:
        account = await account_for(token)
        if key not in _users:  # another request may have made them meanwhile
            _users[key] = _new_user(token, account)
    return _users[key]


def _new_user(token: str, account: str) -> User:
    exclusions = ExclusionStore(account)
    drill_attempts = DrillAttemptStore(account)
    return User(
        token_key(token),
        account,
        RepertoireAnalysisPipeline(
            repertoire_source=LichessRepertoireSource(
                lichess_token=token,
                list_studies=lambda: fetch_studies_afresh(token),
                excluded_studies=exclusions.excluded_studies,
            ),
            game_source=CacheGameSource(get_game_cache()),
            drill_attempts=drill_attempts.attempts,
        ),
        ChessComSync(get_game_cache(), client=ChessComClient),
        exclusions,
        drill_attempts,
    )


def invalidate_analyses():
    """
    For when a Chess.com account's cached games changed without a Sync, so
    whose User it is isn't known.
    """
    for user in _users.values():
        user.pipeline.invalidate_games()
