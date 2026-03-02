from __future__ import annotations

import argparse
import os
import sys
from collections import defaultdict, deque
from typing import Iterable

from sqlalchemy import BigInteger, Boolean, Integer, MetaData, create_engine, func, select, text
from sqlalchemy.engine import Connection
from sqlalchemy.engine.url import make_url
from sqlalchemy.exc import SQLAlchemyError


DEFAULT_SQLITE_URL = "sqlite:///./local.db"
SKIP_TABLES = {"alembic_version"}
DEFAULT_PASSWORD_HASH = "$2b$12$LZzq8h0Qm5a.1wX0mOr1Eek3ctz0wGmKq9V2KQ9vH9JrJZ8N7OZHy"  # "changeme"
SKIP_FK_ZERO_FOR_TABLES = {"ticket_assignments"}
FK_VALIDATE_TABLES = {"ticket_assignments"}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="One-time migration: copy SQLite data into Postgres."
    )
    parser.add_argument(
        "--sqlite-url",
        default=DEFAULT_SQLITE_URL,
        help="SQLite source URL (default: sqlite:///./local.db)",
    )
    parser.add_argument(
        "--postgres-url",
        default=os.getenv("DATABASE_URL", ""),
        help="Postgres destination URL (default: DATABASE_URL)",
    )
    parser.add_argument(
        "--clear-destination",
        action="store_true",
        help="Truncate destination tables before import (default: false).",
    )
    parser.add_argument(
        "--batch-size",
        type=int,
        default=1000,
        help="Rows per insert batch (default: 1000).",
    )
    return parser.parse_args()


def ensure_postgres_url(url: str) -> None:
    if not url:
        raise ValueError(
            "Destination Postgres URL is required (set DATABASE_URL or --postgres-url)."
        )
    backend = make_url(url).get_backend_name()
    if backend != "postgresql":
        raise ValueError(f"Destination must be Postgres; got backend '{backend}'.")


def reflect_metadata(engine) -> MetaData:
    metadata = MetaData()
    metadata.reflect(bind=engine)
    return metadata


def build_dependency_order(metadata: MetaData) -> list[str]:
    deps: dict[str, set[str]] = defaultdict(set)
    dependents: dict[str, set[str]] = defaultdict(set)

    for table in metadata.tables.values():
        if table.name.startswith("sqlite_") or table.name in SKIP_TABLES:
            continue
        deps[table.name] = deps.get(table.name, set())
        for fk in table.foreign_keys:
            ref_table = fk.column.table.name
            if ref_table == table.name:
                continue
            if ref_table.startswith("sqlite_") or ref_table in SKIP_TABLES:
                continue
            deps[table.name].add(ref_table)
            dependents[ref_table].add(table.name)

    queue = deque(sorted(name for name, ref in deps.items() if not ref))
    order: list[str] = []
    while queue:
        name = queue.popleft()
        order.append(name)
        for child in sorted(dependents.get(name, set())):
            deps[child].discard(name)
            if not deps[child]:
                queue.append(child)

    if len(order) != len(deps):
        remaining = sorted(name for name in deps if name not in order)
        raise RuntimeError(
            "Detected cyclic foreign key dependencies across tables: "
            f"{', '.join(remaining)}. "
            "Resolve cycles or make FKs nullable for a two-phase update."
        )

    return order


def find_self_ref_columns(table) -> list[str]:
    columns: list[str] = []
    for fk in table.foreign_keys:
        if fk.column.table.name == table.name:
            if not fk.parent.nullable:
                raise RuntimeError(
                    f"Self-referential FK column {table.name}.{fk.parent.name} is not nullable."
                )
            columns.append(fk.parent.name)
    return columns


def normalize_value(value, column) -> object:
    if value is None:
        return None
    if isinstance(column.type, Boolean):
        if isinstance(value, bool):
            return value
        if isinstance(value, (int,)):
            return bool(value)
        if isinstance(value, str):
            lowered = value.strip().lower()
            if lowered in {"1", "t", "true", "yes", "y"}:
                return True
            if lowered in {"0", "f", "false", "no", "n"}:
                return False
    return value


def coerce_missing_value(column) -> object | None:
    if column.server_default is not None:
        return None
    if column.name == "password_hash":
        return DEFAULT_PASSWORD_HASH
    return None


def row_batches(result, batch_size: int) -> Iterable[list[dict]]:
    while True:
        batch = result.mappings().fetchmany(batch_size)
        if not batch:
            break
        yield batch


def truncate_destination(conn: Connection, table_names: list[str]) -> None:
    if not table_names:
        return
    quoted = ", ".join(f'"{name}"' for name in table_names)
    conn.execute(text(f"TRUNCATE {quoted} CASCADE"))


def reset_sequences(conn: Connection, metadata: MetaData) -> None:
    for table in metadata.tables.values():
        pk_columns = [col for col in table.primary_key.columns]
        for pk_col in pk_columns:
            if not isinstance(pk_col.type, (Integer, BigInteger)):
                continue
            seq_name = conn.execute(
                text("SELECT pg_get_serial_sequence(:table_name, :column_name)"),
                {"table_name": table.name, "column_name": pk_col.name},
            ).scalar()
            if not seq_name:
                continue
            max_value = conn.execute(select(func.max(table.c[pk_col.name]))).scalar()
            if max_value is None:
                conn.execute(
                    text("SELECT setval(:seq, 1, false)"),
                    {"seq": seq_name},
                )
            else:
                conn.execute(
                    text("SELECT setval(:seq, :value, true)"),
                    {"seq": seq_name, "value": int(max_value)},
                )


def migrate(sqlite_url: str, postgres_url: str, clear_destination: bool, batch_size: int) -> None:
    ensure_postgres_url(postgres_url)

    sqlite_engine = create_engine(sqlite_url)
    postgres_engine = create_engine(postgres_url)

    source_metadata = reflect_metadata(sqlite_engine)
    dest_metadata = reflect_metadata(postgres_engine)

    table_order = build_dependency_order(source_metadata)

    skipped_rows: dict[str, int] = defaultdict(int)

    with sqlite_engine.connect() as source_conn, postgres_engine.begin() as dest_conn:
        if clear_destination:
            truncate_destination(dest_conn, list(reversed(table_order)))

        for table_name in table_order:
            source_table = source_metadata.tables[table_name]
            dest_table = dest_metadata.tables.get(table_name)
            if dest_table is None:
                raise RuntimeError(f"Destination missing table: {table_name}")

            valid_ticket_ids: set[int] | None = None
            valid_user_ids: set[int] | None = None
            if table_name in FK_VALIDATE_TABLES:
                if "tickets" in source_metadata.tables:
                    ticket_table = source_metadata.tables["tickets"]
                    valid_ticket_ids = set(
                        source_conn.execute(select(ticket_table.c.id)).scalars().all()
                    )
                if "users" in source_metadata.tables:
                    user_table = source_metadata.tables["users"]
                    valid_user_ids = set(
                        source_conn.execute(select(user_table.c.id)).scalars().all()
                    )

            self_ref_columns = find_self_ref_columns(source_table)
            pk_columns = [col.name for col in source_table.primary_key.columns]

            result = source_conn.execute(select(source_table))
            pending_self_updates: list[tuple[dict, dict]] = []

            for batch in row_batches(result, batch_size):
                payload = []
                for row in batch:
                    if table_name in FK_VALIDATE_TABLES:
                        if valid_ticket_ids is not None and "ticket_id" in row:
                            if row["ticket_id"] not in valid_ticket_ids:
                                skipped_rows[table_name] += 1
                                continue
                        if valid_user_ids is not None:
                            if "assigned_to" in row and row["assigned_to"] not in valid_user_ids:
                                skipped_rows[table_name] += 1
                                continue
                            if "assigned_by" in row and row["assigned_by"] not in valid_user_ids:
                                skipped_rows[table_name] += 1
                                continue

                    normalized: dict[str, object] = {}
                    for col in dest_table.columns:
                        if col.name not in row:
                            continue
                        value = normalize_value(row[col.name], col)
                        if (
                            table_name in SKIP_FK_ZERO_FOR_TABLES
                            and col.foreign_keys
                            and value == 0
                        ):
                            if col.name == "assigned_to" and "assigned_by" in row:
                                value = row["assigned_by"]
                            else:
                                value = None
                        if value is None:
                            if col.name == "password_hash":
                                normalized[col.name] = DEFAULT_PASSWORD_HASH
                                continue
                            if col.server_default is not None:
                                continue
                            if not col.nullable:
                                fallback = coerce_missing_value(col)
                                if fallback is not None:
                                    value = fallback
                        normalized[col.name] = value

                    for col in dest_table.columns:
                        if col.name in normalized:
                            continue
                        if not col.nullable:
                            fallback = coerce_missing_value(col)
                            if fallback is not None:
                                normalized[col.name] = fallback
                            elif col.server_default is None:
                                raise RuntimeError(
                                    f"Missing required column '{table_name}.{col.name}' "
                                    "with no server default."
                                )

                    if self_ref_columns:
                        update_values: dict[str, object] = {
                            col_name: normalized.get(col_name)
                            for col_name in self_ref_columns
                            if normalized.get(col_name) is not None
                        }
                        if update_values:
                            pk_values: dict[str, object] = {
                                col: normalized[col] for col in pk_columns
                            }
                            pending_self_updates.append((pk_values, update_values))
                        for col_name in self_ref_columns:
                            normalized[col_name] = None

                    payload.append(normalized)

                if payload:
                    dest_conn.execute(dest_table.insert(), payload)

            for pk_values, update_values in pending_self_updates:
                filters = [
                    dest_table.c[pk_name] == pk_value for pk_name, pk_value in pk_values.items()
                ]
                dest_conn.execute(dest_table.update().where(*filters).values(**update_values))

        reset_sequences(dest_conn, dest_metadata)

    if skipped_rows:
        print("Skipped rows due to invalid foreign keys:")
        for table_name in sorted(skipped_rows):
            print(f"- {table_name}: {skipped_rows[table_name]}")


def main() -> int:
    args = parse_args()
    try:
        migrate(
            sqlite_url=args.sqlite_url,
            postgres_url=args.postgres_url,
            clear_destination=args.clear_destination,
            batch_size=args.batch_size,
        )
    except (ValueError, RuntimeError, SQLAlchemyError) as exc:
        print(f"Migration failed: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
