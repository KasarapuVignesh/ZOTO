import logging
import smtplib
from email.message import EmailMessage

from app.core.config import get_settings
from app.constants import SERVICE_LABELS, ServiceType

log = logging.getLogger("zoto.notify")


def new_lead_message(lead_id: int, name: str, company: str | None, email: str, service: str,
                     budget: str | None, timeline: str | None, description: str) -> tuple[str, str]:
    label = SERVICE_LABELS.get(ServiceType(service), service)
    subject = f"[ZOTO] New enquiry #{lead_id}: {name}{f' ({company})' if company else ''}"
    body = (
        f"New enquiry received.\n\n"
        f"Name: {name}\nCompany: {company or '-'}\nEmail: {email}\n"
        f"Service: {label}\nBudget: {budget or '-'}\nTimeline: {timeline or '-'}\n\n"
        f"{description}\n\n"
        f"Reply within 24 hours: fast responses win most first deals."
    )
    return subject, body


def send_email(to: str, subject: str, body: str) -> None:
    """Send a plain-text email, or log it when SMTP is not configured.

    Runs in a background task, so failures are logged rather than raised.
    """
    settings = get_settings()
    if not settings.smtp_host:
        log.info("Email (SMTP not configured) to=%s subject=%s\n%s", to, subject, body)
        return
    msg = EmailMessage()
    msg["From"] = settings.smtp_from
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content(body)
    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as smtp:
            smtp.starttls()
            if settings.smtp_user and settings.smtp_password:
                smtp.login(settings.smtp_user, settings.smtp_password)
            smtp.send_message(msg)
    except (smtplib.SMTPException, OSError):
        log.exception("Failed to send email to %s", to)
