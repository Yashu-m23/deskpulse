from __future__ import annotations

from sqlalchemy.orm import Session

from app.core.enums import Priority
from app.db.models import SlaPolicy
from app.db.session import SessionLocal

SLA_DEFAULTS: dict[Priority, tuple[int, int]] = {
    Priority.P1: (1, 4),
    Priority.P2: (4, 24),
    Priority.P3: (8, 72),
    Priority.P4: (24, 168),
}


def seed_sla_policies(db: Session) -> None:
    for priority, (response_hours, resolution_hours) in SLA_DEFAULTS.items():
        policy = db.get(SlaPolicy, priority)
        if policy is None:
            policy = SlaPolicy(
                priority=priority,
                response_hours=response_hours,
                resolution_hours=resolution_hours,
            )
            db.add(policy)
        else:
            policy.response_hours = response_hours
            policy.resolution_hours = resolution_hours

    db.commit()


def main() -> None:
    db = SessionLocal()
    try:
        seed_sla_policies(db)
    finally:
        db.close()


if __name__ == "__main__":
    main()
