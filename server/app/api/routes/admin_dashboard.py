from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.auth import AuthContext
from app.core.enums import Role
from app.core.schemas import AdminDashboardSummary
from app.db.session import get_db
from app.services import admin_dashboard as admin_dashboard_service

router = APIRouter(tags=["admin-dashboard"], prefix="/admin/dashboard")


@router.get("/summary", response_model=AdminDashboardSummary)
def get_dashboard_summary(
    time_window: str = Query("7d", pattern="^(7d|30d)$"),
    start: str | None = None,
    end: str | None = None,
    db: Session = Depends(get_db),
    auth_context: AuthContext = Depends(require_roles(Role.IT_ADMIN)),
) -> AdminDashboardSummary:
    summary = admin_dashboard_service.get_summary(
        db,
        time_window=time_window,
        timezone="Asia/Kolkata",
        start_override=start,
        end_override=end,
    )
    return AdminDashboardSummary.model_validate(summary)
