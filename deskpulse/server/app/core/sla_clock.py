from __future__ import annotations

from datetime import date, datetime, time, timedelta

BUSINESS_START = time(9, 0)
BUSINESS_END = time(18, 0)
BUSINESS_DAYS = {0, 1, 2, 3, 4}  # Monday=0


def _to_business_start(current: datetime) -> datetime:
    return current.replace(
        hour=BUSINESS_START.hour,
        minute=BUSINESS_START.minute,
        second=0,
        microsecond=0,
    )


def _to_business_end(current: datetime) -> datetime:
    return current.replace(
        hour=BUSINESS_END.hour,
        minute=BUSINESS_END.minute,
        second=0,
        microsecond=0,
    )


def is_business_time(current: datetime, holidays: set[date] | None = None) -> bool:
    if current.weekday() not in BUSINESS_DAYS:
        return False
    if holidays and current.date() in holidays:
        return False
    return BUSINESS_START <= current.time() < BUSINESS_END


def next_business_start(current: datetime, holidays: set[date] | None = None) -> datetime:
    if current.weekday() in BUSINESS_DAYS and current.time() < BUSINESS_START:
        if holidays and current.date() in holidays:
            return next_business_start(current + timedelta(days=1), holidays)
        return _to_business_start(current)
    if current.weekday() in BUSINESS_DAYS and BUSINESS_START <= current.time() < BUSINESS_END:
        if holidays and current.date() in holidays:
            return next_business_start(current + timedelta(days=1), holidays)
        return current

    next_day = current + timedelta(days=1)
    while next_day.weekday() not in BUSINESS_DAYS or (holidays and next_day.date() in holidays):
        next_day += timedelta(days=1)

    return _to_business_start(next_day)


def add_business_hours(
    start: datetime, hours: float, holidays: set[date] | None = None
) -> datetime:
    if hours <= 0:
        return start

    remaining = hours
    cursor = start

    while remaining > 0:
        cursor = next_business_start(cursor, holidays)
        end_of_day = _to_business_end(cursor)
        available = (end_of_day - cursor).total_seconds() / 3600
        if remaining <= available:
            return cursor + timedelta(hours=remaining)
        remaining -= available
        cursor = end_of_day + timedelta(seconds=1)

    return cursor


def business_hours_between(
    start: datetime, end: datetime, holidays: set[date] | None = None
) -> float:
    if end <= start:
        return 0.0

    total = 0.0
    cursor = start

    while cursor < end:
        cursor = next_business_start(cursor, holidays)
        if cursor >= end:
            break

        end_of_day = _to_business_end(cursor)
        segment_end = min(end, end_of_day)
        total += (segment_end - cursor).total_seconds() / 3600

        if segment_end >= end:
            break

        cursor = end_of_day + timedelta(seconds=1)

    return total
