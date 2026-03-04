from __future__ import annotations

from dataclasses import dataclass
import logging

from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.db.models import User
from app.services import ad_client
from app.services.users import upsert_user_from_ad

logger = logging.getLogger(__name__)

_AD_SYNC_LOCK_KEY = 915734125097


@dataclass
class SyncResult:
    synced: int = 0
    not_found: int = 0
    failed: int = 0
    skipped: bool = False


def _supports_advisory_lock(db: Session) -> bool:
    bind = db.get_bind()
    return bind is not None and bind.dialect.name == "postgresql"


def _try_advisory_lock(db: Session) -> bool:
    if not _supports_advisory_lock(db):
        return True
    try:
        value = db.execute(
            text("select pg_try_advisory_lock(:key)"),
            {"key": _AD_SYNC_LOCK_KEY},
        ).scalar()
        return bool(value)
    except Exception as exc:  # pragma: no cover - defensive
        logger.warning("AD sync advisory lock failed; proceeding without lock: %s", exc)
        return True


def _release_advisory_lock(db: Session) -> None:
    if not _supports_advisory_lock(db):
        return
    try:
        db.execute(
            text("select pg_advisory_unlock(:key)"),
            {"key": _AD_SYNC_LOCK_KEY},
        )
    except Exception as exc:  # pragma: no cover - defensive
        logger.warning("AD sync advisory unlock failed: %s", exc)


def _target_employee_ids(db: Session, employee_ids: list[str] | None) -> list[str]:
    if employee_ids:
        return employee_ids
    rows = db.execute(select(User.employee_id)).all()
    return [row[0] for row in rows]


def sync_users(db: Session, employee_ids: list[str] | None = None) -> SyncResult:
    result = SyncResult()
    if not _try_advisory_lock(db):
        result.skipped = True
        return result
    targets = _target_employee_ids(db, employee_ids)
    try:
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
    finally:
        _release_advisory_lock(db)
    return result
