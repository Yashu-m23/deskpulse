from __future__ import annotations

from sqlalchemy.orm import Session

from app.db.models import User
from app.services.ad_client import AdUser
from app.core.passwords import hash_password


def upsert_user_from_ad(db: Session, ad_user: AdUser) -> User:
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
        manager = db.query(User).filter(User.employee_id == ad_user.manager_employee_id).first()
        if manager is not None:
            user.manager_id = manager.id

    db.commit()
    db.refresh(user)
    return user
