"""
Branded HTML email templates for Lomex AI transactional emails.

Minimalist design: dark header, white card, orange accent only.
All styles are inlined for maximum email-client compatibility.
"""

from __future__ import annotations

# ---------------------------------------------------------------------------
# Brand tokens
# ---------------------------------------------------------------------------

_ORANGE        = "#F97316"   # primary accent
_ORANGE_LIGHT  = "#FFF7ED"   # orange-50 tint for callout backgrounds
_ORANGE_BORDER = "#FED7AA"   # orange-200
_HEADER_BG     = "#09090B"   # near-black (matches app nav)
_OUTER_BG      = "#F4F4F5"   # zinc-100 — neutral warm-grey page wrapper
_CARD_BG       = "#FFFFFF"
_TEXT_PRIMARY  = "#09090B"   # zinc-950
_TEXT_BODY     = "#52525B"   # zinc-600
_TEXT_MUTED    = "#A1A1AA"   # zinc-400
_BORDER        = "#E4E4E7"   # zinc-200


# ---------------------------------------------------------------------------
# Layout helpers
# ---------------------------------------------------------------------------

def _base_template(*, preheader: str, body_html: str, year: int = 2025) -> str:
    return f"""<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title>Lomex AI</title>
</head>
<body style="margin:0;padding:0;background-color:{_OUTER_BG};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">

  <div style="display:none;font-size:1px;color:{_OUTER_BG};line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">{preheader}&nbsp;&#847;&nbsp;&#847;&nbsp;&#847;&nbsp;&#847;&nbsp;&#847;</div>

  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
    <tr>
      <td align="center" style="padding:48px 16px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px;">

          <!-- Header -->
          <tr>
            <td align="center" style="background-color:{_HEADER_BG};border-radius:12px 12px 0 0;padding:28px 40px;">
              <span style="font-size:20px;font-weight:700;color:#FFFFFF;letter-spacing:-0.3px;">Lomex AI</span>
            </td>
          </tr>

          <!-- Orange hairline -->
          <tr>
            <td style="height:2px;background-color:{_ORANGE};"></td>
          </tr>

          <!-- Card body -->
          <tr>
            <td style="background-color:{_CARD_BG};padding:40px;border:1px solid {_BORDER};border-top:none;border-radius:0 0 12px 12px;">
              {body_html}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding:20px 0 0 0;">
              <p style="margin:0;font-size:12px;color:{_TEXT_MUTED};line-height:1.6;">
                &copy; {year} Lomex AI &nbsp;&middot;&nbsp; Do not reply to this email.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>

</body>
</html>"""


def _cta_button(text: str, url: str) -> str:
    return f"""
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:32px 0 0 0;">
        <tr>
          <td style="border-radius:8px;background-color:{_ORANGE};">
            <a href="{url}" target="_blank"
               style="display:inline-block;padding:13px 28px;font-size:14px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:8px;letter-spacing:0.1px;">{text}</a>
          </td>
        </tr>
      </table>"""


def _divider() -> str:
    return f'<hr style="border:none;border-top:1px solid {_BORDER};margin:28px 0;" />'


# ---------------------------------------------------------------------------
# Templates
# ---------------------------------------------------------------------------

def otp_email(otp_code: str) -> tuple[str, str]:
    """Return (subject, html_body) for the login OTP email."""
    subject = "Your login verification code"

    body = f"""
      <h1 style="margin:0 0 6px 0;font-size:22px;font-weight:700;color:{_TEXT_PRIMARY};line-height:1.3;">
        Verification code
      </h1>
      <p style="margin:0 0 32px 0;font-size:14px;color:{_TEXT_BODY};line-height:1.6;">
        Use the code below to sign in to your Lomex AI account.
      </p>

      <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
        <tr>
          <td align="center" style="background-color:{_ORANGE_LIGHT};border:1px solid {_ORANGE_BORDER};border-radius:10px;padding:28px 16px;">
            <p style="margin:0 0 4px 0;font-size:11px;font-weight:600;color:{_ORANGE};letter-spacing:2px;text-transform:uppercase;">One-time code</p>
            <p style="margin:0;font-size:40px;font-weight:700;color:{_TEXT_PRIMARY};letter-spacing:10px;font-family:'Courier New',Courier,monospace;">{otp_code}</p>
          </td>
        </tr>
      </table>

      {_divider()}

      <p style="margin:0;font-size:13px;color:{_TEXT_BODY};line-height:1.6;">
        This code expires in <strong>10 minutes</strong>. If you didn't request this, you can safely ignore this email.
      </p>
    """

    return subject, _base_template(
        preheader=f"Your Lomex AI verification code: {otp_code}",
        body_html=body,
    )


def password_reset_email(reset_link: str) -> tuple[str, str]:
    """Return (subject, html_body) for the password-reset email."""
    subject = "Reset your password"

    body = f"""
      <h1 style="margin:0 0 6px 0;font-size:22px;font-weight:700;color:{_TEXT_PRIMARY};line-height:1.3;">
        Reset your password
      </h1>
      <p style="margin:0 0 6px 0;font-size:14px;color:{_TEXT_BODY};line-height:1.6;">
        We received a request to reset your Lomex AI password. Click the button below to set a new one.
      </p>
      <p style="margin:0;font-size:14px;color:{_TEXT_BODY};line-height:1.6;">
        This link expires in <strong>1 hour</strong>.
      </p>

      {_cta_button("Reset Password", reset_link)}

      {_divider()}

      <p style="margin:0;font-size:13px;color:{_TEXT_BODY};line-height:1.6;">
        If you didn't request a password reset, no action is needed — your account is secure.
      </p>
      <p style="margin:12px 0 0 0;font-size:12px;color:{_TEXT_MUTED};line-height:1.6;">
        Button not working? Copy and paste this link:<br />
        <a href="{reset_link}" style="color:{_ORANGE};word-break:break-all;">{reset_link}</a>
      </p>
    """

    return subject, _base_template(
        preheader="Reset your Lomex AI password — link expires in 1 hour",
        body_html=body,
    )


def invite_email(invite_link: str, inviter_name: str | None = None) -> tuple[str, str]:
    """Return (subject, html_body) for the platform invitation email."""
    subject = "You've been invited to Lomex AI"

    from_line = (
        f"<strong>{inviter_name}</strong> has invited you to join"
        if inviter_name
        else "You've been invited to join"
    )

    body = f"""
      <h1 style="margin:0 0 6px 0;font-size:22px;font-weight:700;color:{_TEXT_PRIMARY};line-height:1.3;">
        You're invited
      </h1>
      <p style="margin:0 0 32px 0;font-size:14px;color:{_TEXT_BODY};line-height:1.6;">
        {from_line} <strong>Lomex AI</strong>. Accept your invitation to get started.
      </p>

      {_cta_button("Accept Invitation", invite_link)}

      {_divider()}

      <p style="margin:0;font-size:13px;color:{_TEXT_BODY};line-height:1.6;">
        This invitation expires in <strong>48 hours</strong>. If you weren't expecting this, you can safely ignore it.
      </p>
      <p style="margin:12px 0 0 0;font-size:12px;color:{_TEXT_MUTED};line-height:1.6;">
        Button not working? Copy and paste this link:<br />
        <a href="{invite_link}" style="color:{_ORANGE};word-break:break-all;">{invite_link}</a>
      </p>
    """

    return subject, _base_template(
        preheader="You've been invited to join Lomex AI",
        body_html=body,
    )
