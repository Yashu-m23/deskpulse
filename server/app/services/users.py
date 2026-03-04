from __future__ import annotations

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.db.models import User
from app.services import ad_client
from app.services.ad_client import AdUser
from app.core.passwords import hash_password


def upsert_user_from_ad(db: Session, ad_user: AdUser, visited: set[str] | None = None) -> User:
    if visited is None:
        visited = set()
    if ad_user.employee_id in visited:
        user = db.query(User).filter(User.employee_id == ad_user.employee_id).first()
        if user is not None:
            return user
    visited.add(ad_user.employee_id)
    user = db.query(User).filter(User.employee_id == ad_user.employee_id).first()
    if user is None:
        user = User(
            employee_id=ad_user.employee_id,
            first_name=ad_user.first_name,
            last_name=ad_user.last_name,
            email=ad_user.email,
            password_hash=hash_password("changeme"),
            department=ad_user.department,
            manager_id=None,
            role="EMPLOYEE",
            is_active=ad_user.is_active,
        )
        db.add(user)
    else:
        user.first_name = ad_user.first_name
        user.last_name = ad_user.last_name
        user.email = ad_user.email
        user.department = ad_user.department
        user.is_active = ad_user.is_active

    if ad_user.manager_employee_id:
        manager_employee_id = ad_user.manager_employee_id
        if manager_employee_id != ad_user.employee_id and manager_employee_id not in visited:
            manager = db.query(User).filter(User.employee_id == manager_employee_id).first()
            if manager is None:
                manager_ad = ad_client.get_user_safe(manager_employee_id)
                if manager_ad is not None:
                    manager = upsert_user_from_ad(db, manager_ad, visited=visited)
            if manager is not None:
                user.manager_id = manager.id

    db.commit()
    db.refresh(user)
    return user


def search_users(db: Session, query: str, active_only: bool = True) -> list[User]:
    trimmed = query.strip()
    if not trimmed:
        return []
    pattern = f"%{trimmed}%"
    stmt = select(User).where(
        or_(
            User.employee_id.ilike(pattern),
            User.email.ilike(pattern),
            User.first_name.ilike(pattern),
            User.last_name.ilike(pattern),
        )
    )
    if active_only:
        stmt = stmt.where(User.is_active.is_(True))
    stmt = stmt.order_by(User.last_name.asc(), User.first_name.asc()).limit(20)
    return list(db.execute(stmt).scalars())
