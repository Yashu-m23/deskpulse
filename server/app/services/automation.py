from __future__ import annotations

import asyncio
import os
import logging
from collections.abc import Coroutine
from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session
from temporalio import activity
from temporalio.common import WorkflowIDReusePolicy
from temporalio.client import Client

from app.core.enums import Priority, Role, TicketStatus
from app.core.settings import get_settings
from app.db.models import Ticket, TicketAssignment, User
from app.db.session import SessionLocal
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
            fallback = _select_fallback_agent(db)
            if fallback is None:
                logger.warning("No active support agents available for auto-assign")
                return
            assigned_agent_id = fallback.id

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
        ticket = db.get(Ticket, ticket_id)
        if ticket is None:
            return
        flags = compute_breach_flags(ticket, datetime.now(timezone.utc))
        if not flags["response_breached"]:
            return
        shift = get_active_shift(db, datetime.now(timezone.utc))
        if shift and shift.team_lead_id:
            logger.warning(
                "Response SLA breached for ticket %s. Notifying team lead %s.",
                ticket_id,
                shift.team_lead_id,
            )
        else:
            logger.warning("Response SLA breached for ticket %s.", ticket_id)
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
        ticket = db.get(Ticket, ticket_id)
        if ticket is None:
            return
        flags = compute_breach_flags(ticket, datetime.now(timezone.utc))
        if not flags["resolution_breached"]:
            return
        shift = get_active_shift(db, datetime.now(timezone.utc))
        if shift and shift.team_lead_id:
            logger.warning(
                "Resolution SLA breached for ticket %s. Notifying team lead %s.",
                ticket_id,
                shift.team_lead_id,
            )
        else:
            logger.warning("Resolution SLA breached for ticket %s.", ticket_id)
    finally:
        db.close()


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
