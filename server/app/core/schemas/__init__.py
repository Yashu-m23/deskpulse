from __future__ import annotations

from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

from app.core.enums import AssetStatus, AssetType, Category, Priority, Role, TicketStatus


class UserCreate(BaseModel):
    employee_id: str
    first_name: str
    last_name: str
    email: str
    department: str
    manager_id: int | None = None
    role: Role
    is_active: bool = True


class UserUpdate(BaseModel):
    first_name: str | None = None
    last_name: str | None = None
    email: str | None = None
    department: str | None = None
    manager_id: int | None = None
    role: Role | None = None
    is_active: bool | None = None


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    employee_id: str
    first_name: str
    last_name: str
    email: str
    department: str
    manager_id: int | None
    role: Role
    is_active: bool
    created_at: datetime
    updated_at: datetime


class LoginRequest(BaseModel):
    email: str
    password: str
    active_role: Role


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    active_role: Role
    user_id: int
    employee_id: str


class AuthMeResponse(BaseModel):
    user_id: int
    employee_id: str
    email: str
    stored_role: Role
    active_role: Role
    allowed_roles: list[Role]
    first_name: str
    last_name: str


class SwitchRoleRequest(BaseModel):
    active_role: Role


class SwitchRoleResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    active_role: Role


class AdUserRead(BaseModel):
    employee_id: str
    first_name: str
    last_name: str
    email: str
    department: str
    manager_employee_id: str | None
    is_active: bool


class AdSyncRequest(BaseModel):
    employee_ids: list[str] | None = None


class AdSyncResponse(BaseModel):
    synced: int
    not_found: int
    failed: int
    skipped: bool = False


class SlaPolicyCreate(BaseModel):
    priority: Priority
    response_hours: Annotated[int, Field(ge=1)]
    resolution_hours: Annotated[int, Field(ge=1)]


class SlaPolicyUpdate(BaseModel):
    response_hours: int
    resolution_hours: int


class SlaPolicyRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    priority: Priority
    response_hours: int
    resolution_hours: int
    updated_at: datetime


class TicketCreate(BaseModel):
    employee_id: str
    category: Category
    subject: str
    description: str
    assigned_agent_id: int | None = None
    kb_acknowledged: bool = False


class TicketRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    ticket_number: str
    requester_id: int
    manager_id: int | None = None
    routing_department: str | None = None
    routing_reason: str | None = None
    category: Category
    priority: Priority
    status: TicketStatus
    assigned_agent_id: int | None
    assigned_agent_name: str | None = None
    assigned_agent_employee_id: str | None = None
    requester_name: str | None = None
    requester_employee_id: str | None = None
    subject: str
    description: str
    due_response_at: datetime
    due_resolution_at: datetime
    first_response_at: datetime | None
    resolved_at: datetime | None
    closed_at: datetime | None
    created_at: datetime
    updated_at: datetime
    response_breached: bool = False
    resolution_breached: bool = False
    kb_suggestions: list["KbArticleRead"] = []


class TicketAssign(BaseModel):
    assigned_agent_id: int


class TicketUpdateStatus(BaseModel):
    status: TicketStatus


class TicketMessageCreate(BaseModel):
    sender_id: int
    message_body: str
    is_internal_note: bool = False


class TicketMessageRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    ticket_id: int
    sender_id: int
    message_body: str
    is_internal_note: bool
    created_at: datetime


class TicketListResponse(BaseModel):
    items: list[TicketRead]
    total: int
    limit: int
    offset: int


class TicketMessageListResponse(BaseModel):
    items: list[TicketMessageRead]
    total: int


class TicketAssignmentCreate(BaseModel):
    ticket_id: int
    assigned_to: int
    assigned_by: int


class TicketAssignmentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    ticket_id: int
    assigned_to: int
    assigned_by: int
    assigned_at: datetime
    unassigned_at: datetime | None


class TicketAssignmentUserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    employee_id: str
    first_name: str
    last_name: str


class TicketAssignmentWithUserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    ticket_id: int
    assigned_at: datetime
    unassigned_at: datetime | None
    assigned_to_user: TicketAssignmentUserRead


class TicketAssignmentListResponse(BaseModel):
    items: list[TicketAssignmentWithUserRead]
    total: int
    limit: int


class OnCallShiftCreate(BaseModel):
    agent_id: int
    team_lead_id: int | None = None
    starts_at: datetime
    ends_at: datetime


class OnCallShiftUpdate(BaseModel):
    agent_id: int | None = None
    team_lead_id: int | None = None
    starts_at: datetime | None = None
    ends_at: datetime | None = None


class OnCallShiftRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    agent_id: int
    team_lead_id: int | None
    starts_at: datetime
    ends_at: datetime
    created_at: datetime


class AssetCreate(BaseModel):
    asset_tag: str
    type: AssetType
    brand: str
    model: str
    serial_number: str
    status: AssetStatus


class AssetUpdate(BaseModel):
    type: AssetType | None = None
    brand: str | None = None
    model: str | None = None
    serial_number: str | None = None
    status: AssetStatus | None = None


class AssetAssign(BaseModel):
    assigned_to: int


class AssetReturn(BaseModel):
    pass


class AssetRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    asset_tag: str
    type: AssetType
    brand: str
    model: str
    serial_number: str
    status: AssetStatus
    created_at: datetime
    updated_at: datetime
    current_owner: UserRead | None = None


class AssetListResponse(BaseModel):
    items: list[AssetRead]
    total: int


class AssetAssignmentCreate(BaseModel):
    asset_id: int
    assigned_to: int


class AssetAssignmentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    asset_id: int
    assigned_to: int
    assigned_at: datetime
    returned_at: datetime | None


class AssetAssignmentUserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    employee_id: str
    first_name: str
    last_name: str
    email: str


class AssetAssignmentWithUserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    asset_id: int
    assigned_to: int
    assigned_at: datetime
    returned_at: datetime | None
    assigned_to_user: AssetAssignmentUserRead


class AssetAssignmentListResponse(BaseModel):
    items: list[AssetAssignmentWithUserRead]
    total: int


class KbArticleCreate(BaseModel):
    title: str
    content: str
    category: Category
    search_keywords: str | None = None
    search_vector: str | None = None
    is_published: bool = False


class KbArticleUpdate(BaseModel):
    title: str | None = None
    content: str | None = None
    category: Category | None = None
    search_keywords: str | None = None
    search_vector: str | None = None
    is_published: bool | None = None


class KbArticleRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    content: str
    category: Category
    search_keywords: str | None
    search_vector: str | None
    is_published: bool
    created_by: int
    created_at: datetime
    updated_at: datetime


class KbArticleListResponse(BaseModel):
    items: list[KbArticleRead]
    total: int
    limit: int
    offset: int


class KbArticleSuggestResponse(BaseModel):
    items: list[KbArticleRead]
    total: int


class TicketSatisfactionCreate(BaseModel):
    rating: Annotated[int, Field(ge=1, le=5)]
    comment: Annotated[str | None, Field(max_length=500)] = None


class AdminDashboardRange(BaseModel):
    start: datetime
    end: datetime


class AdminDashboardTicketsCreated(BaseModel):
    total: int
    by_priority: dict[str, int]
    by_category: dict[str, int]


class AdminDashboardTicketsOpen(BaseModel):
    total: int
    by_status: dict[str, int]
    by_priority: dict[str, int]


class AdminDashboardSlaBreached(BaseModel):
    response: int
    resolution: int


class AdminDashboardTickets(BaseModel):
    created_in_window: AdminDashboardTicketsCreated
    open_now: AdminDashboardTicketsOpen


class AdminDashboardSla(BaseModel):
    breached_open_now: AdminDashboardSlaBreached


class AdminDashboardAssets(BaseModel):
    total: int
    assigned: int


class AdminDashboardKb(BaseModel):
    total: int
    published: int


class AdminDashboardSatisfaction(BaseModel):
    avg_rating: float | None
    responses: int


class AdminDashboardSummary(BaseModel):
    time_window: str
    timezone: str
    generated_at: datetime
    range: AdminDashboardRange
    tickets: AdminDashboardTickets
    sla: AdminDashboardSla
    assets: AdminDashboardAssets
    kb: AdminDashboardKb
    satisfaction: AdminDashboardSatisfaction


class TicketSatisfactionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    ticket_id: int
    rating: int
    comment: str | None
    submitted_by: int
    submitted_at: datetime


class SatisfactionSummaryItem(BaseModel):
    assignee_id: int | None
    assignee_name: str | None
    average_rating: float
    total_responses: int


class SatisfactionSummaryResponse(BaseModel):
    items: list[SatisfactionSummaryItem]
    total: int


class TicketSatisfactionDetail(BaseModel):
    ticket_id: int
    ticket_number: str
    subject: str
    status: TicketStatus
    requester_id: int
    assignee_id: int | None
    assignee_name: str | None
    rating: int
    comment: str | None
    submitted_by: int
    submitted_at: datetime


class SatisfactionResponseListResponse(BaseModel):
    items: list[TicketSatisfactionDetail]
    total: int
