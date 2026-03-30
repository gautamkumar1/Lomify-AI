from app.core.config import get_settings


def calculate_cost(prompt_tokens: int, completion_tokens: int) -> float:
    settings = get_settings()
    return (prompt_tokens / 1000.0) * settings.prompt_cost_per_1k_tokens + (
        completion_tokens / 1000.0
    ) * settings.completion_cost_per_1k_tokens
