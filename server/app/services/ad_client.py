from __future__ import annotations

from dataclasses import dataclass

import httpx

from app.core.settings import get_settings


@dataclass(frozen=True)
class AdUser:
    employee_id: str
    first_name: str
    last_name: str
    email: str
    department: str
    manager_employee_id: str | None
    is_active: bool


class AdUserNotFoundError(Exception):
    pass


class AdServiceUnavailableError(Exception):
    pass


def get_user(employee_id: str) -> AdUser:
    settings = get_settings()
    url = f"{settings.mock_ad_base_url}/mock-ad/users/{employee_id}"

    try:
        response = httpx.get(url, timeout=5.0)
    except httpx.HTTPError as exc:
        raise AdServiceUnavailableError("Mock AD service unavailable") from exc

    if response.status_code == 404:
        raise AdUserNotFoundError(f"AD user not found: {employee_id}")
    if response.status_code >= 500:
        raise AdServiceUnavailableError("Mock AD service error")

    response.raise_for_status()
    payload = response.json()

    return AdUser(
        employee_id=payload["employee_id"],
        first_name=payload["first_name"],
        last_name=payload["last_name"],
        email=payload["email"],
        department=payload["department"],
        manager_employee_id=payload.get("manager_employee_id"),
        is_active=payload["is_active"],
    )


def get_user_safe(employee_id: str) -> AdUser | None:
    try:
        return get_user(employee_id)
    except AdUserNotFoundError:
        return None
