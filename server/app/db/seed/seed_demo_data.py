from __future__ import annotations

from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.core.enums import AssetStatus, AssetType, Category, Role
from app.db.models import Asset, AssetAssignment, KbArticle, OnCallShift, User
from app.db.seed.seed_holidays import seed_holidays
from app.db.seed.seed_sla_policies import seed_sla_policies
from app.db.session import SessionLocal
from app.services import ad_client
from app.services.users import upsert_user_from_ad
from app.core.passwords import hash_password


def seed_users_from_ad(db: Session, count: int = 50) -> None:
    for i in range(1, count + 1):
        employee_id = f"EMP-{i:04d}"
        try:
            ad_user = ad_client.get_user(employee_id)
        except ad_client.AdUserNotFoundError:
            continue
        except ad_client.AdServiceUnavailableError:
            # Skip AD seeding if mock service is down; allows local seed without external deps.
            break
        user = upsert_user_from_ad(db, ad_user)
        # Seed deterministic passwords like user0074 for EMP-0074.
        user.password_hash = hash_password(f"user{i:04d}")
        if user.manager_id is None and ad_user.manager_employee_id:
            manager = db.query(User).filter(User.employee_id == ad_user.manager_employee_id).first()
            if manager is not None:
                user.manager_id = manager.id
                db.commit()


def seed_support_org_roles(db: Session) -> None:
    # Promote a stable Support org for team lead assignment tests.
    lead = (
        db.query(User)
        .filter(User.employee_id == "EMP-0001", User.is_active.is_(True))
        .first()
    )
    if lead is not None:
        lead.role = Role.TEAM_LEAD

    agents = (
        db.query(User)
        .filter(User.employee_id.in_([f"EMP-{i:04d}" for i in range(6, 11)]))
        .all()
    )
    for agent in agents:
        if agent.is_active:
            agent.role = Role.SUPPORT_AGENT

    db.commit()


def seed_on_call_shifts(db: Session) -> None:
    desired_count = 6
    existing_shifts = db.query(OnCallShift).order_by(OnCallShift.starts_at).all()
    if len(existing_shifts) >= desired_count:
        return

    agents = (
        db.query(User)
        .filter(User.role == Role.SUPPORT_AGENT, User.is_active.is_(True))
        .order_by(User.id)
        .all()
    )
    leads = (
        db.query(User)
        .filter(User.role == Role.TEAM_LEAD, User.is_active.is_(True))
        .order_by(User.id)
        .all()
    )
    if not agents:
        return

    now = datetime.now(timezone.utc)
    lead = leads[0] if leads else None
    shifts = []
    base_start = max([shift.ends_at for shift in existing_shifts], default=now)
    if base_start < now:
        base_start = now
    for idx in range(len(existing_shifts), desired_count):
        agent = agents[idx % len(agents)]
        start = base_start + timedelta(hours=(idx - len(existing_shifts)) * 8)
        end = start + timedelta(hours=8)
        shifts.append(
            OnCallShift(
                agent_id=agent.id,
                team_lead_id=lead.id if lead else None,
                starts_at=start,
                ends_at=end,
            )
        )
    db.add_all(shifts)
    db.commit()


def seed_assets(db: Session, count: int = 12) -> None:
    existing = db.query(Asset).first()
    if existing is not None:
        return

    assets: list[Asset] = []
    types = [AssetType.LAPTOP, AssetType.MONITOR, AssetType.PERIPHERAL]
    statuses = [AssetStatus.AVAILABLE, AssetStatus.AVAILABLE, AssetStatus.RETIRED]
    for idx in range(1, count + 1):
        assets.append(
            Asset(
                asset_tag=f"AST-{idx:04d}",
                type=types[idx % len(types)],
                brand=f"Brand-{idx % 5}",
                model=f"Model-{idx % 7}",
                serial_number=f"SN-{idx:06d}",
                status=statuses[idx % len(statuses)],
            )
        )
    db.add_all(assets)
    db.commit()


def seed_asset_assignments(db: Session, count: int = 5) -> None:
    existing = db.query(AssetAssignment).first()
    if existing is not None:
        return

    users = db.query(User).filter(User.is_active.is_(True)).order_by(User.id).all()
    if not users:
        return

    assets = db.query(Asset).filter(Asset.status == AssetStatus.AVAILABLE).order_by(Asset.id).all()
    if not assets:
        return

    now = datetime.now(timezone.utc)
    assignments: list[AssetAssignment] = []
    for idx, asset in enumerate(assets[:count]):
        user = users[idx % len(users)]
        assignments.append(
            AssetAssignment(
                asset_id=asset.id,
                assigned_to=user.id,
                assigned_at=now - timedelta(days=idx),
            )
        )
        asset.status = AssetStatus.ASSIGNED

    db.add_all(assignments)
    db.commit()


def seed_kb_articles(db: Session) -> None:
    existing = db.query(KbArticle).first()
    if existing is not None:
        return

    articles = [
        KbArticle(
            title="Reset VPN Client",
            content="Steps to reset the VPN client and clear cached credentials.",
            category=Category.NETWORK,
            search_keywords="vpn reset client",
            search_vector=None,
            is_published=True,
            created_by=1,
        ),
        KbArticle(
            title="Laptop Won't Boot",
            content="Check power cable, perform hard reset, and run diagnostics.",
            category=Category.HARDWARE,
            search_keywords="laptop boot power reset",
            search_vector=None,
            is_published=True,
            created_by=1,
        ),
        KbArticle(
            title="Software Install Request",
            content="How to request approved software and required approvals.",
            category=Category.SOFTWARE,
            search_keywords="software install request approval",
            search_vector=None,
            is_published=True,
            created_by=1,
        ),
        KbArticle(
            title="Access Request Form",
            content="Submit access requests and track approval status.",
            category=Category.ACCESS,
            search_keywords="access request form approval",
            search_vector=None,
            is_published=True,
            created_by=1,
        ),
    ]
    db.add_all(articles)
    db.commit()


def main() -> None:
    db = SessionLocal()
    try:
        seed_holidays(db)
        seed_sla_policies(db)
        seed_users_from_ad(db, count=50)
        seed_support_org_roles(db)
        seed_on_call_shifts(db)
        seed_assets(db, count=12)
        seed_asset_assignments(db, count=5)
        seed_kb_articles(db)
    finally:
        db.close()


if __name__ == "__main__":
    main()
