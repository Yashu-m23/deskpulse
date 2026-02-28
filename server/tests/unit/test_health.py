from fastapi.testclient import TestClient


def test_healthcheck_returns_ok_or_degraded(client: TestClient) -> None:
    response = client.get("/health")
    assert response.status_code in {200, 503}

    payload = response.json()
    assert payload["service"]
    assert payload["version"]
    assert payload["environment"]
    assert payload["database"] in {"ok", "error"}
    assert payload["status"] in {"ok", "degraded"}
