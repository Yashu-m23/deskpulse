from app.core.enums import AssetStatus, AssetType, Category, Priority, Role, TicketStatus


def test_role_enum_values() -> None:
    assert {e.value for e in Role} == {"EMPLOYEE", "SUPPORT_AGENT", "TEAM_LEAD", "IT_ADMIN"}


def test_priority_enum_values() -> None:
    assert {e.value for e in Priority} == {"P1", "P2", "P3", "P4"}


def test_category_enum_values() -> None:
    assert {e.value for e in Category} == {"HARDWARE", "SOFTWARE", "NETWORK", "ACCESS"}


def test_ticket_status_enum_values() -> None:
    assert {e.value for e in TicketStatus} == {
        "OPEN",
        "ASSIGNED",
        "IN_PROGRESS",
        "AWAITING_USER",
        "RESOLVED",
        "CLOSED",
    }


def test_asset_type_enum_values() -> None:
    assert {e.value for e in AssetType} == {"LAPTOP", "MONITOR", "PERIPHERAL"}


def test_asset_status_enum_values() -> None:
    assert {e.value for e in AssetStatus} == {"AVAILABLE", "ASSIGNED", "RETIRED"}
