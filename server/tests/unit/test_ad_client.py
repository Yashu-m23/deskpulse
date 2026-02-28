import httpx
import pytest

from app.services import ad_client


class DummyResponse:
    def __init__(self, status_code: int, payload: dict | None = None):
        self.status_code = status_code
        self._payload = payload or {}

    def raise_for_status(self) -> None:
        if self.status_code >= 400:
            raise httpx.HTTPStatusError(
                "error",
                request=httpx.Request("GET", "http://test"),
                response=httpx.Response(self.status_code),
            )

    def json(self) -> dict:
        return self._payload


def test_ad_client_success(monkeypatch):
    payload = {
        "employee_id": "EMP-0001",
        "first_name": "Ava",
        "last_name": "Ng",
        "email": "ava@example.com",
        "department": "IT",
        "manager_employee_id": None,
        "is_active": True,
    }

    def fake_get(*args, **kwargs):
        return DummyResponse(200, payload)

    monkeypatch.setattr(ad_client.httpx, "get", fake_get)
    user = ad_client.get_user("EMP-0001")
    assert user.employee_id == "EMP-0001"


def test_ad_client_not_found(monkeypatch):
    def fake_get(*args, **kwargs):
        return DummyResponse(404)

    monkeypatch.setattr(ad_client.httpx, "get", fake_get)
    with pytest.raises(ad_client.AdUserNotFoundError):
        ad_client.get_user("EMP-9999")
