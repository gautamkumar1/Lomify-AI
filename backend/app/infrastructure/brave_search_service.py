"""Brave Search API client for web search toggle feature."""
from __future__ import annotations

import asyncio
import logging
import re
import httpx

logger = logging.getLogger(__name__)


class BraveSearchResult:
    def __init__(self, title: str, url: str, description: str):
        self.title = title
        self.url = url
        self.description = description
        self.page_content: str = ""


class BraveSearchService:
    BASE_URL = "https://api.search.brave.com/res/v1/web/search"

    def __init__(
        self,
        api_key: str,
        result_count: int = 10,
        fetch_pages_count: int = 5,
        page_content_max_chars: int = 8000,
    ) -> None:
        self._api_key = api_key
        self._result_count = result_count
        self._fetch_pages_count = fetch_pages_count
        self._page_content_max_chars = page_content_max_chars

    async def _fetch_page_text(self, url: str) -> str:
        """Fetch a webpage and extract readable plain text content."""
        try:
            headers = {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                "Accept": "text/html,application/xhtml+xml",
                "Accept-Language": "sv,en;q=0.9",
            }
            async with httpx.AsyncClient(
                timeout=12.0,
                follow_redirects=True,
            ) as client:
                response = await client.get(url, headers=headers)
                response.raise_for_status()
                html = response.text

            # Remove script, style, nav, footer blocks entirely
            html = re.sub(
                r'<(script|style|nav|footer|header|aside)[^>]*>.*?</\1>',
                '',
                html,
                flags=re.DOTALL | re.IGNORECASE,
            )
            # Strip all remaining HTML tags
            text = re.sub(r'<[^>]+>', ' ', html)
            # Normalize whitespace
            text = re.sub(r'\s+', ' ', text).strip()
            cap = self._page_content_max_chars
            return text[:cap] if len(text) > cap else text

        except Exception as exc:
            logger.debug("Page fetch failed for %s: %s", url, exc)
            return ""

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

            raw_results = data.get("web", {}).get("results", [])
            results: list[BraveSearchResult] = []
            for item in raw_results:
                results.append(
                    BraveSearchResult(
                        title=item.get("title", ""),
                        url=item.get("url", ""),
                        description=item.get("description", ""),
                    )
                )

            if results:
                n_fetch = min(self._fetch_pages_count, len(results))
                top_results = results[:n_fetch]
                page_texts = await asyncio.gather(
                    *[self._fetch_page_text(r.url) for r in top_results],
                    return_exceptions=True,
                )
                for i, text in enumerate(page_texts):
                    if isinstance(text, str) and text:
                        results[i].page_content = text
                        logger.info(
                            "Fetched page content for result [%d]: %d chars from %s",
                            i + 1,
                            len(text),
                            results[i].url,
                        )
                    else:
                        logger.debug(
                            "No page content for result [%d]: %s",
                            i + 1,
                            results[i].url,
                        )

            logger.info(
                "Brave Search completed: %d results, %d with page content",
                len(results),
                sum(1 for r in results if r.page_content),
            )
            return results

        except Exception as exc:
            logger.warning("Brave Search failed: %s", exc)
            return []
