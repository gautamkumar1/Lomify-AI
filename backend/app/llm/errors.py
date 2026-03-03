"""Structured errors for Azure OpenAI service. Not for direct controller use."""


class AzureOpenAIError(Exception):
    """Base for Azure OpenAI service errors."""

    def __init__(self, message: str, code: str = "azure_openai_error") -> None:
        self.code = code
        self.message = message
        super().__init__(message)


class AzureOpenAITimeoutError(AzureOpenAIError):
    def __init__(self, message: str = "Request timed out") -> None:
        super().__init__(message, code="timeout")


class AzureOpenAIRateLimitError(AzureOpenAIError):
    def __init__(self, message: str = "Rate limit exceeded") -> None:
        super().__init__(message, code="rate_limit")


class AzureOpenAIAuthError(AzureOpenAIError):
    def __init__(self, message: str = "Invalid API key or endpoint") -> None:
        super().__init__(message, code="auth_error")


class AzureOpenAIServiceError(AzureOpenAIError):
    def __init__(self, message: str, code: str = "service_error") -> None:
        super().__init__(message, code=code)
