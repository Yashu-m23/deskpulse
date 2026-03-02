from __future__ import annotations

from collections.abc import AsyncGenerator, Generator
from pathlib import Path
import os

import httpx
import fastapi.concurrency
import starlette.concurrency
import pytest
from sqlalchemy import create_engine
from sqlalchemy.pool import StaticPool
from sqlalchemy.orm import Session, sessionmaker

from app.core.settings import get_settings
from app.db.base import Base
from app.db.session import get_db


@pytest.fixture
def db_engine(tmp_path: Path):
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    return engine


@pytest.fixture
def db_session(db_engine) -> Generator[Session, None, None]:
    SessionLocal = sessionmaker(bind=db_engine, autocommit=False, autoflush=False)
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
async def client(db_engine) -> AsyncGenerator[httpx.AsyncClient, None]:
    os.environ["SLA_POLICY_CHECK"] = "false"
    os.environ["TEMPORAL_ENABLED"] = "false"
    get_settings.cache_clear()
    from app.main import app

    async def _run_sync(func, *args, **kwargs):
        return func(*args, **kwargs)

    fastapi.concurrency.run_in_threadpool = _run_sync
    starlette.concurrency.run_in_threadpool = _run_sync

    SessionLocal = sessionmaker(bind=db_engine, autocommit=False, autoflush=False)

    async def override_get_db():
        db = SessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as test_client:
        yield test_client

    app.dependency_overrides.clear()
