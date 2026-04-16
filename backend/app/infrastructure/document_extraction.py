"""Extract plain text from file bytes by content type. Used by document ingestion."""
from __future__ import annotations

# Optional extractors for PDF/DOCX
try:
    from pypdf import PdfReader
except ImportError:
    PdfReader = None  # type: ignore[misc, assignment]
try:
    from docx import Document as DocxDocument
except ImportError:
    DocxDocument = None  # type: ignore[misc, assignment]

AUDIO_CONTENT_TYPES = frozenset(
    {
        "audio/mpeg",
        "audio/mp3",
        "audio/wav",
        "audio/x-wav",
        "audio/wave",
        "video/mp4",
        "audio/mp4",
        "audio/webm",
        "audio/x-m4a",
    }
)

AUDIO_EXTENSIONS = frozenset({".mp3", ".wav", ".mp4", ".webm", ".m4a"})


class UnsupportedContentTypeError(Exception):
    """Raised when content_type is not supported for text extraction."""

    def __init__(self, content_type: str) -> None:
        self.content_type = content_type
        super().__init__(f"Unsupported content type for text extraction: {content_type}")


def extract_text_from_bytes(content: bytes, content_type: str) -> str:
    """
    Extract plain text from file content based on content_type.
    Supports: text/plain, application/pdf, application/vnd.openxmlformats-officedocument.wordprocessingml.document (docx).
    Raises UnsupportedContentTypeError for unsupported types.
    """
    ct = (content_type or "").strip().lower()

    if ct in ("text/plain", "text/html"):
        return content.decode("utf-8", errors="replace")

    if ct == "application/pdf" and PdfReader is not None:
        import io
        reader = PdfReader(io.BytesIO(content))
        parts = []
        for page_num, page in enumerate(reader.pages, start=1):
            try:
                text = page.extract_text() or ""
            except Exception:
                text = ""
            if text.strip():
                parts.append(f"<<<PAGE_{page_num}>>>\n{text}")
        return "\n\n".join(parts)

    if ct == "application/vnd.openxmlformats-officedocument.wordprocessingml.document" and DocxDocument is not None:
        import io
        doc = DocxDocument(io.BytesIO(content))
        return "\n\n".join(p.text for p in doc.paragraphs if p.text)

    if ct == "application/pdf":
        raise UnsupportedContentTypeError(ct) from None  # pypdf not installed
    if "wordprocessingml" in ct or ct == "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
        raise UnsupportedContentTypeError(ct) from None  # python-docx not installed

    raise UnsupportedContentTypeError(ct)
