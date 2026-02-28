from datetime import datetime, timezone
from typing import Any

import pytest
from pydantic import ValidationError

from app.core.enums import AssetStatus, AssetType, Category, Priority, Role, TicketStatus
from app.core.schemas import (
    AssetAssignmentCreate,
    AssetCreate,
    AssetUpdate,
    KbArticleCreate,
    KbArticleUpdate,
    OnCallShiftCreate,
    OnCallShiftUpdate,
    SlaPolicyCreate,
    TicketAssignmentCreate,
    TicketCreate,
    TicketMessageCreate,
    TicketSatisfactionCreate,
    TicketUpdate,
    UserCreate,
)


def test_user_create_valid() -> None:
    model = UserCreate(
        employee_id="EMP-001",
        first_name="Ava",
        last_name="Ng",
        email="ava@example.com",
        department="IT",
        manager_id=None,
        role=Role.EMPLOYEE,
        is_active=True,
    )
    assert model.role == Role.EMPLOYEE


def test_user_create_invalid_role() -> None:
    payload: dict[str, Any] = {
        "employee_id": "EMP-002",
        "first_name": "Kai",
        "last_name": "Lee",
        "email": "kai@example.com",
        "department": "IT",
        "role": "INVALID",
    }
    with pytest.raises(ValidationError):
        UserCreate(**payload)


def test_sla_policy_create_valid() -> None:
    model = SlaPolicyCreate(priority=Priority.P1, response_hours=1, resolution_hours=4)
    assert model.priority == Priority.P1


def test_ticket_create_valid() -> None:
    model = TicketCreate(
        requester_id=1,
        category=Category.SOFTWARE,
        priority=Priority.P2,
        subject="Cannot login",
        description="SSO fails",
        assigned_agent_id=None,
    )
    assert model.category == Category.SOFTWARE


def test_ticket_update_allows_partial() -> None:
    model = TicketUpdate(status=TicketStatus.IN_PROGRESS)
    assert model.status == TicketStatus.IN_PROGRESS


def test_ticket_message_create_defaults_internal_note_false() -> None:
    model = TicketMessageCreate(sender_id=10, message_body="hello")
    assert model.is_internal_note is False


def test_ticket_assignment_create_valid() -> None:
    model = TicketAssignmentCreate(ticket_id=1, assigned_to=2, assigned_by=3)
    assert model.ticket_id == 1


def test_on_call_shift_create_valid() -> None:
    model = OnCallShiftCreate(
        agent_id=5,
        team_lead_id=6,
        starts_at=datetime(2026, 2, 28, 9, 0, 0, tzinfo=timezone.utc),
        ends_at=datetime(2026, 2, 28, 18, 0, 0, tzinfo=timezone.utc),
    )
    assert model.agent_id == 5


def test_on_call_shift_update_allows_partial() -> None:
    model = OnCallShiftUpdate(team_lead_id=7)
    assert model.team_lead_id == 7


def test_asset_create_valid() -> None:
    model = AssetCreate(
        asset_tag="AT-100",
        type=AssetType.LAPTOP,
        brand="Lenovo",
        model="T14",
        serial_number="SN-123",
        status=AssetStatus.AVAILABLE,
    )
    assert model.status == AssetStatus.AVAILABLE


def test_asset_update_allows_partial() -> None:
    model = AssetUpdate(status=AssetStatus.RETIRED)
    assert model.status == AssetStatus.RETIRED


def test_asset_assignment_create_valid() -> None:
    model = AssetAssignmentCreate(asset_id=1, assigned_to=2)
    assert model.assigned_to == 2


def test_kb_article_create_valid() -> None:
    model = KbArticleCreate(
        title="Reset password",
        content="Steps...",
        category=Category.ACCESS,
        search_keywords="password, reset",
        search_vector=None,
        is_published=True,
        created_by=1,
    )
    assert model.is_published is True


def test_kb_article_update_allows_partial() -> None:
    model = KbArticleUpdate(is_published=False)
    assert model.is_published is False


def test_ticket_satisfaction_create_valid() -> None:
    model = TicketSatisfactionCreate(ticket_id=10, rating=5, comment=None, submitted_by=3)
    assert model.rating == 5


def test_ticket_satisfaction_create_invalid_rating() -> None:
    with pytest.raises(ValidationError):
        TicketSatisfactionCreate(ticket_id=10, rating=0, comment=None, submitted_by=3)
