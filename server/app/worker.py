from __future__ import annotations

import asyncio
from datetime import datetime, timedelta, timezone

from temporalio import workflow
from temporalio.client import Client
from temporalio.worker import Worker

from app.core.settings import get_settings


def _ensure_aware(value: datetime | str) -> datetime:
    if isinstance(value, str):
        value = datetime.fromisoformat(value)
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


@workflow.defn
class P1AutoAssignWorkflow:
    @workflow.run
    async def run(self, ticket_id: int) -> None:
        await workflow.sleep(timedelta(minutes=15))
        await workflow.execute_activity(
            "activity_auto_assign_p1",
            ticket_id,
            start_to_close_timeout=timedelta(minutes=5),
        )


@workflow.defn
class ResponseBreachWorkflow:
    @workflow.run
    async def run(self, payload: dict) -> None:
        ticket_id = int(payload["ticket_id"])
        due_at = _ensure_aware(payload["due_at"])
        delay = due_at - workflow.now()
        if delay.total_seconds() > 0:
            await workflow.sleep(delay)
        await workflow.execute_activity(
            "activity_check_response_breach",
            ticket_id,
            start_to_close_timeout=timedelta(minutes=5),
        )


@workflow.defn
class ResolutionBreachWorkflow:
    @workflow.run
    async def run(self, payload: dict) -> None:
        ticket_id = int(payload["ticket_id"])
        due_at = _ensure_aware(payload["due_at"])
        delay = due_at - workflow.now()
        if delay.total_seconds() > 0:
            await workflow.sleep(delay)
        await workflow.execute_activity(
            "activity_check_resolution_breach",
            ticket_id,
            start_to_close_timeout=timedelta(minutes=5),
        )


@workflow.defn
class AutoCloseWorkflow:
    @workflow.run
    async def run(self, payload: dict) -> None:
        ticket_id = int(payload["ticket_id"])
        resolved_at_snapshot = payload["resolved_at"]
        updated_at_snapshot = payload["updated_at"]
        resolved_at = _ensure_aware(resolved_at_snapshot)
        target = resolved_at + timedelta(days=3)
        delay = target - workflow.now()
        if delay.total_seconds() > 0:
            await workflow.sleep(delay)
        await workflow.execute_activity(
            "activity_auto_close",
            {
                "ticket_id": ticket_id,
                "resolved_at": resolved_at_snapshot,
                "updated_at": updated_at_snapshot,
            },
            start_to_close_timeout=timedelta(minutes=5),
        )


async def main() -> None:
    from app.services import automation

    settings = get_settings()
    client = await Client.connect(settings.temporal_address, namespace=settings.temporal_namespace)
    worker = Worker(
        client,
        task_queue=settings.temporal_task_queue,
        workflows=[
            P1AutoAssignWorkflow,
            ResponseBreachWorkflow,
            ResolutionBreachWorkflow,
            AutoCloseWorkflow,
        ],
        activities=[
            automation.activity_auto_assign_p1,
            automation.activity_check_response_breach,
            automation.activity_check_resolution_breach,
            automation.activity_auto_close,
        ],
    )
    await worker.run()


if __name__ == "__main__":
    asyncio.run(main())
