from collections.abc import AsyncGenerator
import os

os.environ.setdefault("DATABASE_URL", "sqlite:///./test.db")
os.environ.setdefault("TEMPORAL_ENABLED", "false")

import httpx
import pytest

from app.core.settings import get_settings


@pytest.fixture
async def client() -> AsyncGenerator[httpx.AsyncClient, None]:
    os.environ["SLA_POLICY_CHECK"] = "false"
    get_settings.cache_clear()
    from app.main import app

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as test_client:
        yield test_client
