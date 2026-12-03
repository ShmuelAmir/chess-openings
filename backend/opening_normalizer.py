"""Cleans opening names from Lichess studies and Chess.com ECO URLs into one form."""

import re


class OpeningNormalizer:
    @staticmethod
    def normalize(name: str) -> str:
        if not name:
            return ""

        name = OpeningNormalizer._remove_redundant_prefix(name)
        name = name.replace("-", " ")
        name = re.sub(r"\s*-?\d+\..*$", "", name)
        return " ".join(name.split())

    @staticmethod
    def _remove_redundant_prefix(name: str) -> str:
        # A chapter is often named "Vienna: Accepted" inside a study already
        # named for the opening, so the part before the colon only repeats it.
        if ":" in name:
            return name.split(":", 1)[1].strip()
        return name

    @staticmethod
    def from_eco_url(eco_url: str) -> str:
        """Returns "" when the URL has no /openings/<slug> at its end."""
        if not eco_url:
            return ""

        match = re.search(r"/openings/([^/]+)$", eco_url)
        if not match:
            return ""
        return OpeningNormalizer.normalize(match.group(1))

    @staticmethod
    def from_study_chapter_pair(
        study_name: str,
        chapter_name: str,
    ) -> tuple[str, str]:
        """Returns (opening name, chapter name), the chapter without the study
        name it starts with, unless that would leave it empty."""
        norm_study = OpeningNormalizer.normalize(study_name)
        norm_chapter = OpeningNormalizer.normalize(chapter_name)

        if norm_chapter.startswith(norm_study):
            remainder = norm_chapter[len(norm_study) :].strip()
            if remainder.startswith("-"):
                remainder = remainder[1:].strip()
            if remainder:
                norm_chapter = remainder

        return norm_study, norm_chapter
