from fastapi.testclient import TestClient

from app.main import app


def test_lookup_not_found() -> None:
    client = TestClient(app)
    response = client.get("/mock-ad/users/EMP-9999")
    assert response.status_code == 404


def test_lookup_found() -> None:
    client = TestClient(app)
    response = client.get("/mock-ad/users/EMP-0001")
    assert response.status_code == 200
    payload = response.json()
    assert payload["employee_id"] == "EMP-0001"
    assert payload["first_name"]
    assert payload["last_name"]
    assert payload["email"]
    assert payload["department"]
    assert "manager_employee_id" in payload
    assert "is_active" in payload
