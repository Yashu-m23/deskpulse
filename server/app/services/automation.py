from __future__ import annotations

import asyncio
import os
import logging
from collections.abc import Coroutine
from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from temporalio import activity
from temporalio.common import WorkflowIDReusePolicy
from temporalio.client import Client

from app.core.enums import Priority, Role, SlaBreachNotificationStatus, SlaBreachType, TicketStatus
from app.core.settings import get_settings
from app.db.models import SlaBreachNotification, Ticket, TicketAssignment, User
from app.db.session import SessionLocal
from app.services import notifications
from app.services.on_call import get_active_shift

logger = logging.getLogger(__name__)


def _run_activity_inline() -> bool:
    return os.getenv("PYTEST_CURRENT_TEST") is not None


def _run_async(coro: Coroutine[object, object, object]) -> None:
    try:
        loop = asyncio.get_running_loop()
    except RuntimeError:
        asyncio.run(coro)
        return
    loop.create_task(coro)


async def _get_temporal_client() -> Client:
    settings = get_settings()
    return await Client.connect(settings.temporal_address, namespace=settings.temporal_namespace)


def _workflow_id(ticket_id: int, suffix: str) -> str:
    return f"ticket-{ticket_id}-{suffix}"


def _temporal_enabled() -> bool:
    return get_settings().temporal_enabled


def schedule_ticket_automation(db: Session, ticket: Ticket) -> None:
    del db
    if not _temporal_enabled():
        return

    if ticket.priority == Priority.P1 and ticket.assigned_agent_id is None:
        _run_async(
            _start_workflow(
                "P1AutoAssignWorkflow",
                _workflow_id(ticket.id, "p1-auto-assign"),
                ticket.id,
            )
        )

    _run_async(
        _start_workflow(
            "ResponseBreachWorkflow",
            _workflow_id(ticket.id, "response-breach"),
            {"ticket_id": ticket.id, "due_at": ticket.due_response_at},
        )
    )
    _run_async(
        _start_workflow(
            "ResolutionBreachWorkflow",
            _workflow_id(ticket.id, "resolution-breach"),
            {"ticket_id": ticket.id, "due_at": ticket.due_resolution_at},
        )
    )


def reschedule_response_breach(db: Session, ticket: Ticket) -> None:
    del db
    if not _temporal_enabled():
        return

    workflow_id = _workflow_id(ticket.id, "response-breach")
    _run_async(_cancel_workflow(workflow_id))
    _run_async(
        _start_workflow(
            "ResponseBreachWorkflow",
            workflow_id,
            {"ticket_id": ticket.id, "due_at": ticket.due_response_at},
            reuse_policy=WorkflowIDReusePolicy.ALLOW_DUPLICATE,
        )
    )


def reschedule_resolution_breach(db: Session, ticket: Ticket) -> None:
    del db
    if not _temporal_enabled():
        return

    workflow_id = _workflow_id(ticket.id, "resolution-breach")
    _run_async(_cancel_workflow(workflow_id))
    _run_async(
        _start_workflow(
            "ResolutionBreachWorkflow",
            workflow_id,
            {"ticket_id": ticket.id, "due_at": ticket.due_resolution_at},
            reuse_policy=WorkflowIDReusePolicy.ALLOW_DUPLICATE,
        )
    )


def schedule_auto_close(db: Session, ticket: Ticket) -> None:
    del db
    if not _temporal_enabled():
        return

    if ticket.status != TicketStatus.RESOLVED or ticket.resolved_at is None:
        return

    _run_async(
        _start_workflow(
            "AutoCloseWorkflow",
            _workflow_id(ticket.id, "auto-close"),
            {
                "ticket_id": ticket.id,
                "resolved_at": ticket.resolved_at,
                "updated_at": ticket.updated_at,
            },
        )
    )


async def _start_workflow(
    workflow_name: str,
    workflow_id: str,
    payload: object,
    reuse_policy: WorkflowIDReusePolicy = WorkflowIDReusePolicy.TERMINATE_IF_RUNNING,
) -> None:
    settings = get_settings()
    try:
        client = await _get_temporal_client()
        await client.start_workflow(
            workflow_name,
            payload,
            id=workflow_id,
            task_queue=settings.temporal_task_queue,
            id_reuse_policy=reuse_policy,
        )
    except Exception as exc:  # pragma: no cover - defensive
        logger.warning("Failed to start workflow %s: %s", workflow_id, exc)


async def _cancel_workflow(workflow_id: str) -> None:
    try:
        client = await _get_temporal_client()
        handle = client.get_workflow_handle(workflow_id)
        await handle.cancel()
    except Exception:
        logger.info("Workflow %s not cancelled (not found or already closed)", workflow_id)


def cancel_ticket_workflows(ticket_id: int, suffixes: list[str]) -> None:
    if not _temporal_enabled():
        return
    for suffix in suffixes:
        _run_async(_cancel_workflow(_workflow_id(ticket_id, suffix)))


def _select_fallback_agent(db: Session) -> User | None:
    subq = (
        select(
            TicketAssignment.assigned_to,
            func.max(TicketAssignment.assigned_at).label("last_assigned_at"),
        )
        .group_by(TicketAssignment.assigned_to)
        .subquery()
    )
    epoch = datetime(1970, 1, 1, tzinfo=timezone.utc)
    query = (
        select(User)
        .where(User.role == Role.SUPPORT_AGENT, User.is_active.is_(True))
        .outerjoin(subq, subq.c.assigned_to == User.id)
        .order_by(func.coalesce(subq.c.last_assigned_at, epoch).asc(), User.id.asc())
    )
    return db.execute(query).scalars().first()


def select_fallback_agent(db: Session) -> User | None:
    return _select_fallback_agent(db)


def _activity_auto_assign_p1_sync(ticket_id: int) -> None:
    from app.services import tickets as ticket_service

    db = SessionLocal()
    try:
        ticket = db.get(Ticket, ticket_id)
        if ticket is None:
            return
        if ticket.assigned_agent_id is not None:
            return
        if ticket.status in {TicketStatus.RESOLVED, TicketStatus.CLOSED}:
            return

        now = datetime.now(timezone.utc)
        shift = get_active_shift(db, now)
        assigned_agent_id: int | None = shift.agent_id if shift else None
        if assigned_agent_id is None:
            logger.warning("No active on-call agent available for P1 auto-assign")
            return

        assigned_by = assigned_agent_id
        if shift and shift.team_lead_id is not None:
            assigned_by = shift.team_lead_id

        ticket_service.assign_ticket(
            db,
            ticket_id=ticket_id,
            assigned_agent_id=assigned_agent_id,
            assigned_by=assigned_by,
            cancel_p1_auto_assign=False,
        )
        logger.info("Auto-assigned P1 ticket %s to agent %s", ticket_id, assigned_agent_id)
    finally:
        db.close()


@activity.defn
async def activity_auto_assign_p1(ticket_id: int) -> None:
    if _run_activity_inline():
        _activity_auto_assign_p1_sync(ticket_id)
        return
    await asyncio.to_thread(_activity_auto_assign_p1_sync, ticket_id)


def _activity_check_response_breach_sync(ticket_id: int) -> None:
    from app.services.tickets import compute_breach_flags

    db = SessionLocal()
    try:
        settings = get_settings()
        if not settings.email_enabled:
            return
        ticket = db.get(Ticket, ticket_id)
        if ticket is None:
            return
        flags = compute_breach_flags(ticket, datetime.now(timezone.utc))
        if not flags["response_breached"]:
            return
        _notify_breach(db, ticket, SlaBreachType.RESPONSE, ticket.due_response_at)
    finally:
        db.close()


@activity.defn
async def activity_check_response_breach(ticket_id: int) -> None:
    if _run_activity_inline():
        _activity_check_response_breach_sync(ticket_id)
        return
    await asyncio.to_thread(_activity_check_response_breach_sync, ticket_id)


def _activity_check_resolution_breach_sync(ticket_id: int) -> None:
    from app.services.tickets import compute_breach_flags

    db = SessionLocal()
    try:
        settings = get_settings()
        if not settings.email_enabled:
            return
        ticket = db.get(Ticket, ticket_id)
        if ticket is None:
            return
        flags = compute_breach_flags(ticket, datetime.now(timezone.utc))
        if not flags["resolution_breached"]:
            return
        _notify_breach(db, ticket, SlaBreachType.RESOLUTION, ticket.due_resolution_at)
    finally:
        db.close()


def _get_user_contact(db: Session, user_id: int | None) -> tuple[str | None, str | None]:
    if user_id is None:
        return None, None
    user = db.get(User, user_id)
    if user is None:
        return None, None
    return f"{user.first_name} {user.last_name}", user.email


def _resolve_breach_recipients(
    db: Session, now: datetime
) -> tuple[list[str], str | None, int | None]:
    shift = get_active_shift(db, now)
    if shift and shift.team_lead_id:
        name, email = _get_user_contact(db, shift.team_lead_id)
        if email:
            return [email], name, shift.team_lead_id
    admins = (
        db.execute(select(User).where(User.role == Role.IT_ADMIN, User.is_active.is_(True)))
        .scalars()
        .all()
    )
    emails = [admin.email for admin in admins if admin.email]
    return _dedupe_emails(emails), None, None


def _dedupe_emails(emails: list[str]) -> list[str]:
    seen: set[str] = set()
    unique: list[str] = []
    for email in emails:
        if email in seen:
            continue
        seen.add(email)
        unique.append(email)
    return unique


def _create_pending_notification(db: Session, ticket_id: int, breach_type: SlaBreachType) -> bool:
    notification = SlaBreachNotification(
        ticket_id=ticket_id,
        breach_type=breach_type,
        status=SlaBreachNotificationStatus.PENDING,
    )
    db.add(notification)
    try:
        db.commit()
        return True
    except IntegrityError:
        db.rollback()
        return False


def _mark_notification_sent(
    db: Session, ticket_id: int, breach_type: SlaBreachType, sent_at: datetime
) -> None:
    notification = (
        db.execute(
            select(SlaBreachNotification).where(
                SlaBreachNotification.ticket_id == ticket_id,
                SlaBreachNotification.breach_type == breach_type,
            )
        )
        .scalars()
        .first()
    )
    if notification is None:
        return
    notification.status = SlaBreachNotificationStatus.SENT
    notification.sent_at = sent_at
    db.commit()


def _delete_notification(db: Session, ticket_id: int, breach_type: SlaBreachType) -> None:
    notification = (
        db.execute(
            select(SlaBreachNotification).where(
                SlaBreachNotification.ticket_id == ticket_id,
                SlaBreachNotification.breach_type == breach_type,
            )
        )
        .scalars()
        .first()
    )
    if notification is None:
        return
    db.delete(notification)
    db.commit()


def _notify_breach(
    db: Session, ticket: Ticket, breach_type: SlaBreachType, due_at: datetime
) -> None:
    now = datetime.now(timezone.utc)
    recipients, team_lead_name, team_lead_id = _resolve_breach_recipients(db, now)
    if not recipients:
        logger.warning("SLA breach for ticket %s but no recipients found", ticket.id)
        return

    if not _create_pending_notification(db, ticket.id, breach_type):
        return

    assigned_name, _ = _get_user_contact(db, ticket.assigned_agent_id)
    requester_name, _ = _get_user_contact(db, ticket.requester_id)
    subject, body = notifications.build_sla_breach_email(
        ticket=ticket,
        breach_type=breach_type,
        due_at=due_at,
        now=now,
        team_lead_name=team_lead_name,
        assigned_agent_name=assigned_name,
        requester_name=requester_name,
    )
    try:
        notifications.send_email(recipients, subject, body)
        _mark_notification_sent(db, ticket.id, breach_type, now)
        if team_lead_id:
            logger.warning(
                "SLA breached for ticket %s. Notified team lead %s.",
                ticket.id,
                team_lead_id,
            )
        else:
            logger.warning("SLA breached for ticket %s. Notified IT Admins.", ticket.id)
    except Exception as exc:
        _delete_notification(db, ticket.id, breach_type)
        logger.warning("Failed to send SLA breach email for ticket %s: %s", ticket.id, exc)


@activity.defn
async def activity_check_resolution_breach(ticket_id: int) -> None:
    if _run_activity_inline():
        _activity_check_resolution_breach_sync(ticket_id)
        return
    await asyncio.to_thread(_activity_check_resolution_breach_sync, ticket_id)


def _activity_auto_close_sync(
    ticket_id: int, resolved_at_snapshot: datetime, updated_at_snapshot: datetime
) -> None:
    from app.services import tickets as ticket_service

    db = SessionLocal()
    try:
        ticket = db.get(Ticket, ticket_id)
        if ticket is None:
            return
        if ticket.status != TicketStatus.RESOLVED:
            return
        if ticket.updated_at > updated_at_snapshot:
            return
        ticket_service.update_status(db, ticket_id, TicketStatus.CLOSED)
        logger.info("Auto-closed ticket %s", ticket_id)
    finally:
        db.close()


@activity.defn
async def activity_auto_close(
    ticket_id: int, resolved_at_snapshot: datetime, updated_at_snapshot: datetime
) -> None:
    if _run_activity_inline():
        _activity_auto_close_sync(ticket_id, resolved_at_snapshot, updated_at_snapshot)
        return
    await asyncio.to_thread(
        _activity_auto_close_sync, ticket_id, resolved_at_snapshot, updated_at_snapshot
    )
