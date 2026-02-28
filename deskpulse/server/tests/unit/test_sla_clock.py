from datetime import date, datetime, timezone

from app.core.sla_clock import (
    add_business_hours,
    business_hours_between,
    is_business_time,
    next_business_start,
)


def test_is_business_time_weekday() -> None:
    monday = datetime(2026, 3, 2, 10, 0, tzinfo=timezone.utc)
    assert is_business_time(monday) is True


def test_is_business_time_weekend() -> None:
    saturday = datetime(2026, 2, 28, 10, 0, tzinfo=timezone.utc)
    assert is_business_time(saturday) is False


def test_next_business_start_before_open() -> None:
    monday = datetime(2026, 3, 2, 8, 0, tzinfo=timezone.utc)
    expected = datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc)
    assert next_business_start(monday) == expected


def test_next_business_start_weekend() -> None:
    saturday = datetime(2026, 2, 28, 10, 0, tzinfo=timezone.utc)
    expected = datetime(2026, 3, 2, 9, 0, tzinfo=timezone.utc)
    assert next_business_start(saturday) == expected


def test_add_business_hours_spans_days() -> None:
    start = datetime(2026, 3, 2, 17, 0, tzinfo=timezone.utc)
    expected = datetime(2026, 3, 3, 10, 0, tzinfo=timezone.utc)
    assert add_business_hours(start, 2) == expected


def test_business_hours_between_spans_days() -> None:
    start = datetime(2026, 3, 2, 17, 0, tzinfo=timezone.utc)
    end = datetime(2026, 3, 3, 10, 0, tzinfo=timezone.utc)
    assert business_hours_between(start, end) == 2.0


def test_holiday_skipped() -> None:
    holiday = date(2026, 3, 3)
    start = datetime(2026, 3, 3, 10, 0, tzinfo=timezone.utc)
    next_day = next_business_start(start, holidays={holiday})
    assert next_day.date() == date(2026, 3, 4)
