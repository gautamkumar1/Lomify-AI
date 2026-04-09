"""Brave Search API client for web search toggle feature."""
from __future__ import annotations

import logging
import httpx

logger = logging.getLogger(__name__)


class BraveSearchResult:
    def __init__(self, title: str, url: str, description: str):
        self.title = title
        self.url = url
        self.description = description


class BraveSearchService:
    BASE_URL = "https://api.search.brave.com/res/v1/web/search"

    def __init__(self, api_key: str, result_count: int = 5):
        self._api_key = api_key
        self._result_count = result_count

    async def search(self, query: str) -> list[BraveSearchResult]:
        if not self._api_key:
            logger.warning("Brave Search API key not configured; skipping web search")
            return []

        headers = {
            "Accept": "application/json",
            "Accept-Encoding": "gzip",
            "X-Subscription-Token": self._api_key,
        }
        params = {
            "q": query,
            "count": self._result_count,
            "search_lang": "en",
            "safesearch": "moderate",
        }

        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                response = await client.get(self.BASE_URL, headers=headers, params=params)
                response.raise_for_status()
                data = response.json()

            results: list[BraveSearchResult] = []
            for item in data.get("web", {}).get("results", []):
                results.append(
                    BraveSearchResult(
                        title=item.get("title", ""),
                        url=item.get("url", ""),
                        description=item.get("description", ""),
                    )
                )
            logger.info("Brave Search returned %d results", len(results))
            return results

        except Exception as exc:
            logger.warning("Brave Search failed: %s", exc)
            return []
