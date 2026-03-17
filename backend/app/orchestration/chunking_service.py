"""ChunkingService: split raw text into token-sized chunks with overlap and semantic boundaries.

- Configurable chunk size (tokens) and overlap ratio.
- Preserves boundaries: paragraph > sentence > phrase > word.
- No embedding or LLM calls.
"""
from __future__ import annotations

import re
from dataclasses import dataclass

# Optional: use tiktoken for accurate token count; fallback to char-based estimate
try:
    import tiktoken
except ImportError:
    tiktoken = None  # type: ignore[assignment]


@dataclass
class ChunkingConfig:
    """Configuration for text chunking."""

    # Slightly larger default chunk size so documents index into fewer,
    # more semantically complete chunks. RAG context is still bounded
    # separately by ChatService.rag_max_tokens.
    chunk_size_tokens: int = 1200  # target ~1100-1300
    # Keep modest overlap so adjacent chunks carry enough shared context
    # without inflating total index size.
    overlap_ratio: float = 0.08  # ~8% overlap
    encoding_name: str = "cl100k_base"  # OpenAI-style encoding for tiktoken

    def __post_init__(self) -> None:
        if self.chunk_size_tokens < 1:
            raise ValueError("chunk_size_tokens must be >= 1")
        if not 0 <= self.overlap_ratio < 1:
            raise ValueError("overlap_ratio must be in [0, 1)")


class ChunkingService:
    """Splits raw text into chunks by token count with overlap and semantic boundaries."""

    def __init__(self, config: ChunkingConfig | None = None) -> None:
        self._config = config or ChunkingConfig()
        self._encoding = self._get_encoding()

    def _get_encoding(self):
        if tiktoken is None:
            return None
        try:
            return tiktoken.get_encoding(self._config.encoding_name)
        except Exception:
            return None

    def _token_count(self, text: str) -> int:
        if self._encoding is not None:
            return len(self._encoding.encode(text))
        # Fallback: ~4 chars per token
        return max(1, len(text) // 4)

    def chunk_text(self, text: str) -> list[str]:
        """
        Split text into chunks of roughly chunk_size_tokens with overlap_ratio overlap.
        Tries to split at paragraph, sentence, then word boundaries.
        Returns array of chunk strings; does not perform any embedding.
        """
        if not text or not text.strip():
            return []

        target = self._config.chunk_size_tokens
        overlap_tokens = int(target * self._config.overlap_ratio)
        step_tokens = max(1, target - overlap_tokens)

        # Split into segments by semantic boundaries (largest first)
        segments = self._split_into_segments(text.strip())

        if not segments:
            return [text.strip()] if text.strip() else []

        chunks: list[str] = []
        current: list[str] = []
        current_tokens = 0
        i = 0

        while i < len(segments):
            seg = segments[i]
            seg_tokens = self._token_count(seg)

            if current_tokens + seg_tokens <= target or not current:
                current.append(seg)
                current_tokens += seg_tokens
                i += 1
                continue

            # Flush current chunk
            if current:
                chunk_str = "".join(current).strip()
                if chunk_str:
                    chunks.append(chunk_str)

            # Start next chunk with overlap: keep segments from end of previous chunk
            overlap_remaining = overlap_tokens
            new_current: list[str] = []
            new_tokens = 0
            for j in range(len(current) - 1, -1, -1):
                t = self._token_count(current[j])
                if overlap_remaining >= t and overlap_remaining > 0:
                    new_current.insert(0, current[j])
                    new_tokens += t
                    overlap_remaining -= t
                else:
                    break
            current = new_current
            current_tokens = new_tokens
            # Add the segment that didn't fit (may make chunk slightly over target)
            current.append(seg)
            current_tokens += seg_tokens
            i += 1

        if current:
            chunk_str = "".join(current).strip()
            if chunk_str:
                chunks.append(chunk_str)

        return chunks

    def _split_into_segments(self, text: str) -> list[str]:
        """Split text into segments by paragraph, then sentence, then word."""
        parts = re.split(r"\n\s*\n", text)
        out: list[str] = []
        for i, p in enumerate(parts):
            p = p.strip()
            if not p:
                continue
            for s in self._sentence_split(p):
                if s.strip():
                    out.append(s)
            if i < len(parts) - 1:
                out.append("\n\n")
        return out

    def _sentence_split(self, text: str) -> list[str]:
        # Split on sentence boundaries (., !, ? followed by space or end)
        bits = re.split(r"(?<=[.!?])\s+", text)
        result: list[str] = []
        for b in bits:
            b = b.strip()
            if not b:
                continue
            if self._token_count(b) > self._config.chunk_size_tokens:
                result.extend(self._word_split(b))
            else:
                result.append(b + " ")
        return result

    def _word_split(self, text: str) -> list[str]:
        """Split by words when segment is too large."""
        return [w + " " for w in text.split() if w]

