"""Benchmark Azure LLM: measure latency for a single completion and for streaming (TTFT + total).

Run from backend directory (with venv activated and .env present) so .env is loaded:
  cd backend && python -m scripts.benchmark_azure_llm

Optional: pass a message as first arg, e.g.:
  python -m scripts.benchmark_azure_llm "Who is Hob Tracy?"

Uses Azure config from .env (AZURE_OPENAI_*). No app imports — initializes client and calls API directly.
Output: wall-clock and API-reported latency (non-streaming), then TTFT and total time (streaming).
"""
import asyncio
import os
import sys
import time

# Ensure backend root is cwd so .env is found
_backend_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(_backend_root)

# Load .env from backend root (same keys as app)
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass  # rely on env already set

# Azure config from environment
ENDPOINT = "https://lomexaiservice.openai.azure.com/".rstrip("/")
API_KEY = "REDACTED_AZURE_OPENAI_KEY"
DEPLOYMENT = "gpt-fast-chat"
API_VERSION = "2024-12-01-preview"
MAX_TOKENS = 2048
TIMEOUT_SEC = 60


def _get_client():
    """Create Azure OpenAI client (initialized once per run)."""
    from openai import AsyncAzureOpenAI
    return AsyncAzureOpenAI(
        azure_endpoint=ENDPOINT,
        api_key=API_KEY,
        api_version=API_VERSION,
        timeout=float(TIMEOUT_SEC),
    )


async def run_non_streaming(client, messages: list[dict]) -> None:
    """One non-streaming completion; report wall-clock latency."""
    print("--- Non-streaming ---")
    start = time.perf_counter()
    try:
        response = await client.chat.completions.create(
            model=DEPLOYMENT,
            messages=messages,
            max_completion_tokens=MAX_TOKENS,
        )
        wall_ms = int((time.perf_counter() - start) * 1000)
        choice = response.choices[0] if response.choices else None
        if not choice or not choice.message:
            print("  Empty completion response")
            return
        usage = response.usage
        completion_tokens = usage.completion_tokens if usage else 0
        text = choice.message.content or ""
        print(f"  Wall-clock total: {wall_ms} ms")
        print(f"  Completion tokens: {completion_tokens}")
        print(f"  Reply (first 200 chars): {text[:200]!r}")
    except Exception as e:
        print(f"  Error after {int((time.perf_counter() - start) * 1000)} ms: {e}")
    print()


async def run_streaming(client, messages: list[dict]) -> None:
    """One streaming completion; report TTFT and total time."""
    print("--- Streaming ---")
    start = time.perf_counter()
    ttft_ms: int | None = None
    token_count = 0
    full_text: list[str] = []
    try:
        stream = await client.chat.completions.create(
            model=DEPLOYMENT,
            messages=messages,
            stream=True,
            max_completion_tokens=MAX_TOKENS,
        )
        async for event in stream:
            choice = None
            if getattr(event, "choices", None) and len(event.choices) > 0:
                choice = event.choices[0]
            delta_text = ""
            if choice and getattr(choice, "delta", None) and getattr(choice.delta, "content", None):
                delta_text = choice.delta.content or ""
            if delta_text:
                if ttft_ms is None:
                    ttft_ms = int((time.perf_counter() - start) * 1000)
                token_count += 1
                full_text.append(delta_text)
            if getattr(event, "usage", None) is not None:
                break
        total_ms = int((time.perf_counter() - start) * 1000)
        print(f"  Time to first token (TTFT): {ttft_ms} ms" if ttft_ms is not None else "  TTFT: (no content)")
        print(f"  Total time: {total_ms} ms")
        print(f"  Chunks received: {token_count}")
        if full_text:
            reply = "".join(full_text)
            print(f"  Reply (first 200 chars): {reply[:200]!r}")
    except Exception as e:
        print(f"  Error after {int((time.perf_counter() - start) * 1000)} ms: {e}")
    print()


async def main() -> None:
    user_message = sys.argv[1] if len(sys.argv) > 1 else "What is 2+2? Reply in one short sentence."
    messages = [
        {"role": "system", "content": "You are a helpful assistant. Be concise."},
        {"role": "user", "content": user_message},
    ]

    if not ENDPOINT or not API_KEY:
        print("Error: Set AZURE_OPENAI_ENDPOINT and AZURE_OPENAI_API_KEY in .env or environment.")
        sys.exit(1)

    print(f"Message: {user_message!r}\n")
    client = _get_client()

    await run_non_streaming(client, messages)
    await run_streaming(client, messages)

    print("Done. Re-run with a different message to compare (e.g. longer prompt or RAG-style question).")


if __name__ == "__main__":
    asyncio.run(main())
