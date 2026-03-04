from __future__ import annotations

from sqlalchemy.orm import Session

from app.models import AdUser

DEPARTMENTS = [
    "IT",
    "HR",
    "Finance",
    "Security",
    "Support",
    "Engineering",
    "Operations",
    "Facilities",
]
TITLES = [
    "IT Analyst",
    "Support Agent",
    "Systems Engineer",
    "Network Engineer",
    "Security Analyst",
    "IT Manager",
    "Helpdesk Specialist",
]
LOCATIONS = ["New York", "Austin", "Seattle", "Chicago", "Remote", "London"]


def seed_users(db: Session, count: int = 100) -> None:
    existing = db.query(AdUser.id).first()
    if existing is not None:
        return

    for i in range(1, count + 1):
        employee_id = f"EMP-{i:04d}"
        first_name = f"User{i}"
        last_name = f"Test{i}"
        email = f"user{i:04d}@example.com"
        # Ensure a stable IT org for lead + agents to enable team lead assignment tests.
        if i == 1:
            department = "IT"
        elif 6 <= i <= 10:
            department = "IT"
        else:
            department = DEPARTMENTS[(i - 1) % len(DEPARTMENTS)]
        title = TITLES[(i - 1) % len(TITLES)]
        location = LOCATIONS[(i - 1) % len(LOCATIONS)]
        if i == 1:
            manager_employee_id = None
        elif 6 <= i <= 10:
            manager_employee_id = "EMP-0001"
        else:
            manager_employee_id = None if i <= 5 else f"EMP-{((i - 1) % 5) + 1:04d}"

        db.add(
            AdUser(
                employee_id=employee_id,
                first_name=first_name,
                last_name=last_name,
                email=email,
                department=department,
                manager_employee_id=manager_employee_id,
                title=title,
                location=location,
                is_active=True,
            )
        )

    db.commit()
