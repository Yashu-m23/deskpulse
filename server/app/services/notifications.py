from __future__ import annotations

from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
import smtplib

from app.core.enums import SlaBreachType
from app.core.settings import get_settings
from app.db.models import Ticket


def _ensure_aware(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


def _format_timedelta(delta: timedelta) -> str:
    total_seconds = int(max(delta.total_seconds(), 0))
    minutes = total_seconds // 60
    hours = minutes // 60
    days = hours // 24
    hours = hours % 24
    minutes = minutes % 60
    parts: list[str] = []
    if days:
        parts.append(f"{days}d")
    if hours:
        parts.append(f"{hours}h")
    if minutes or not parts:
        parts.append(f"{minutes}m")
    return " ".join(parts)


def build_sla_breach_email(
    ticket: Ticket,
    breach_type: SlaBreachType,
    due_at: datetime,
    now: datetime,
    team_lead_name: str | None,
    assigned_agent_name: str | None,
    requester_name: str | None,
) -> tuple[str, str]:
    due_at = _ensure_aware(due_at)
    now = _ensure_aware(now)
    breach_label = "Response" if breach_type == SlaBreachType.RESPONSE else "Resolution"
    subject = f"[SLA BREACH][{breach_label}] Ticket {ticket.ticket_number}"
    late_by = _format_timedelta(now - due_at)
    assigned_label = assigned_agent_name or "Unassigned"
    requester_label = requester_name or "Unknown"
    lead_label = team_lead_name or "Unknown"
    body_lines = [
        f"Ticket: {ticket.ticket_number}",
        f"Subject: {ticket.subject}",
        f"Priority: {ticket.priority.value}",
        f"Status: {ticket.status.value}",
        f"Breach Type: {breach_label}",
        f"Due At (UTC): {due_at.isoformat()}",
        f"Detected At (UTC): {now.isoformat()}",
        f"Late By: {late_by}",
        f"Assigned Agent: {assigned_label}",
        f"Requester: {requester_label}",
        f"Team Lead: {lead_label}",
    ]
    return subject, "\n".join(body_lines)


def send_email(to_emails: list[str], subject: str, body: str) -> None:
    settings = get_settings()
    message = EmailMessage()
    message["From"] = settings.smtp_from
    message["To"] = ", ".join(to_emails)
    message["Subject"] = subject
    message.set_content(body)

    with smtplib.SMTP(
        settings.smtp_host, settings.smtp_port, timeout=settings.smtp_timeout_seconds
    ) as smtp:
        smtp.send_message(message)
