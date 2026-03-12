"""OpenTelemetry tracing for FastAPI (compliance: request → DB → external calls)."""

import logging

from app.core.config import get_settings

logger = logging.getLogger(__name__)


def instrument_fastapi_app(app: object) -> None:
    """
    Instrument the FastAPI app with OpenTelemetry when OTEL_ENABLED is True.
    Each request gets a trace_id. Set TracerProvider/export via env (e.g. Azure
    Monitor or OTEL_EXPORTER_OTLP_*) or separately; this only adds the FastAPI
    instrumentor so spans are created per request.
    """
    settings = get_settings()
    if not getattr(settings, "otel_enabled", False):
        return
    try:
        from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor

        FastAPIInstrumentor.instrument_app(app)
        logger.info(
            "OpenTelemetry FastAPI instrumentation enabled (service=%s)",
            settings.otel_service_name,
        )
    except ImportError as e:
        logger.warning("OpenTelemetry instrumentation skipped (missing deps): %s", e)
    except Exception as e:
        logger.warning("OpenTelemetry instrumentation failed: %s", e, exc_info=True)
