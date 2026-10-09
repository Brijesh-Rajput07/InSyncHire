class LLMError(Exception):
    """Base class for gateway errors."""


class LLMUnavailableError(LLMError):
    """Every eligible model/key slot is exhausted, rate limited or failing."""


class LLMBadRequestError(LLMError):
    """The request itself is invalid (our bug). Not retried."""
