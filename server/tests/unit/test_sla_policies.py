from app.services import sla_policies


def test_validate_policy_hours_valid() -> None:
    assert sla_policies.validate_policy_hours(2, 4) == {}


def test_validate_policy_hours_response_exceeds_resolution() -> None:
    errors = sla_policies.validate_policy_hours(6, 4)
    assert errors == {"response_hours": "Must be <= resolution_hours"}


def test_validate_policy_hours_minimums() -> None:
    errors = sla_policies.validate_policy_hours(0, -1)
    assert errors == {"response_hours": "Must be >= 1", "resolution_hours": "Must be >= 1"}
