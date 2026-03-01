from __future__ import annotations

from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import User
from app.services import ad_client
from app.services.users import upsert_user_from_ad


@dataclass
class SyncResult:
    synced: int = 0
    not_found: int = 0
    failed: int = 0


def _target_employee_ids(db: Session, employee_ids: list[str] | None) -> list[str]:
    if employee_ids:
        return employee_ids
    rows = db.execute(select(User.employee_id)).all()
    return [row[0] for row in rows]


def sync_users(db: Session, employee_ids: list[str] | None = None) -> SyncResult:
    result = SyncResult()
    targets = _target_employee_ids(db, employee_ids)
    for employee_id in targets:
        try:
            ad_user = ad_client.get_user_safe(employee_id)
        except ad_client.AdServiceUnavailableError:
            result.failed += 1
            continue
        if ad_user is None:
            result.not_found += 1
            continue
        try:
            upsert_user_from_ad(db, ad_user)
        except Exception:
            result.failed += 1
            continue
        result.synced += 1
    return result
