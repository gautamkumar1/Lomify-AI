"""Outbound email: SendGrid when configured; otherwise console logging for local dev."""

from __future__ import annotations

import asyncio
import logging
import sys
from typing import TYPE_CHECKING

from fastapi import HTTPException, status

from app.core.config import get_settings

if TYPE_CHECKING:
    pass

logger = logging.getLogger(__name__)


async def send_email(to: str, subject: str, html_body: str) -> None:
    """Send HTML email via SendGrid if SENDGRID_API_KEY is set; else log to stdout (dev)."""
    settings = get_settings()
    api_key = settings.sendgrid_api_key

    if api_key:
        try:

            def _send_sync() -> None:
                from sendgrid import SendGridAPIClient
                from sendgrid.helpers.mail import Email, Mail

                from_email = Email(settings.email_from_address, settings.email_from_name)
                message = Mail(
                    from_email=from_email,
                    to_emails=to,
                    subject=subject,
                    html_content=html_body,
                )
                client = SendGridAPIClient(api_key)
                response = client.send(message)
                if response.status_code >= 400:
                    raise RuntimeError(
                        f"SendGrid HTTP {response.status_code}: {getattr(response, 'body', b'')!r}"
                    )

            await asyncio.to_thread(_send_sync)
        except Exception as e:
            logger.exception("send_email: SendGrid failure", extra={"to": to, "subject": subject})
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to send email",
            ) from e
        return

    block = (
        "\n"
        + "=" * 72
        + "\n"
        + "[EMAIL DEV FALLBACK — SENDGRID_API_KEY not set]\n"
        + f"TO:      {to}\n"
        + f"SUBJECT: {subject}\n"
        + "-" * 72
        + "\n"
        + html_body
        + "\n"
        + "=" * 72
        + "\n"
    )
    sys.stdout.write(block)
    sys.stdout.flush()
    logger.info("send_email (dev): logged to stdout", extra={"to": to, "subject": subject})
