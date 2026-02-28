from __future__ import annotations

from datetime import date

from sqlalchemy.orm import Session

from app.db.models import Holiday
from app.db.session import SessionLocal

HOLIDAYS: list[tuple[date, str]] = [
    (date(2026, 1, 1), "New Year's Day"),
    (date(2026, 7, 4), "Independence Day"),
    (date(2026, 11, 26), "Thanksgiving Day"),
    (date(2026, 12, 25), "Christmas Day"),
]


def seed_holidays(db: Session) -> None:
    for holiday_date, name in HOLIDAYS:
        existing = db.query(Holiday).filter(Holiday.date == holiday_date).first()
        if existing is None:
            db.add(Holiday(date=holiday_date, name=name))
    db.commit()


def main() -> None:
    db = SessionLocal()
    try:
        seed_holidays(db)
    finally:
        db.close()


if __name__ == "__main__":
    main()
