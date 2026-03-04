from pathlib import Path

import os

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect

from app.core.settings import get_settings


def _alembic_config(repo_root: Path, db_url: str) -> Config:
    os.environ["DATABASE_URL"] = db_url
    get_settings.cache_clear()
    cfg = Config(str(repo_root / "alembic.ini"))
    cfg.set_main_option("script_location", str(repo_root / "app" / "db" / "migrations"))
    cfg.set_main_option("sqlalchemy.url", db_url)
    return cfg


def test_migration_creates_core_tables(tmp_path: Path) -> None:
    db_path = tmp_path / "test.db"
    db_url = f"sqlite:///{db_path}"
    repo_root = Path(__file__).resolve().parents[2]
    cfg = _alembic_config(repo_root, db_url)

    command.upgrade(cfg, "head")

    engine = create_engine(db_url)
    inspector = inspect(engine)
    tables = set(inspector.get_table_names())

    expected_tables = {
        "users",
        "sla_policies",
        "tickets",
        "ticket_messages",
        "ticket_assignments",
        "on_call_shifts",
        "assets",
        "asset_assignments",
        "kb_articles",
        "ticket_satisfaction",
    }
    assert expected_tables.issubset(tables)


def test_unique_constraints_present(tmp_path: Path) -> None:
    db_path = tmp_path / "test_unique.db"
    db_url = f"sqlite:///{db_path}"
    repo_root = Path(__file__).resolve().parents[2]
    cfg = _alembic_config(repo_root, db_url)

    command.upgrade(cfg, "head")

    engine = create_engine(db_url)
    inspector = inspect(engine)

    def unique_columns(table: str) -> set[tuple[str, ...]]:
        uniques = {
            tuple(name for name in item["column_names"] if name)
            for item in inspector.get_unique_constraints(table)
        }
        if uniques:
            return uniques
        indexes = inspector.get_indexes(table)
        return {
            tuple(name for name in item["column_names"] if name)
            for item in indexes
            if item.get("unique")
        }

    assert ("employee_id",) in unique_columns("users")
    assert ("email",) in unique_columns("users")
    assert ("ticket_number",) in unique_columns("tickets")
    assert ("asset_tag",) in unique_columns("assets")


def test_foreign_keys_present(tmp_path: Path) -> None:
    db_path = tmp_path / "test_fk.db"
    db_url = f"sqlite:///{db_path}"
    repo_root = Path(__file__).resolve().parents[2]
    cfg = _alembic_config(repo_root, db_url)

    command.upgrade(cfg, "head")

    engine = create_engine(db_url)
    inspector = inspect(engine)

    ticket_fks = {fk["referred_table"] for fk in inspector.get_foreign_keys("tickets")}
    message_fks = {fk["referred_table"] for fk in inspector.get_foreign_keys("ticket_messages")}
    assignment_fks = {
        fk["referred_table"] for fk in inspector.get_foreign_keys("ticket_assignments")
    }

    assert "users" in ticket_fks
    assert "tickets" in message_fks
    assert "users" in assignment_fks
