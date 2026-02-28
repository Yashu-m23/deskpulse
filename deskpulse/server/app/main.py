import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app.api import api_router
from app.core.enums import Priority
from app.core.settings import get_settings
from app.db.models import SlaPolicy
from app.db.session import SessionLocal

settings = get_settings()

app = FastAPI(title=settings.app_name, version=settings.app_version)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router)


@app.on_event("startup")
def validate_sla_policies() -> None:
    if os.getenv("SLA_POLICY_CHECK", "true").lower() not in {"1", "true", "yes"}:
        return

    db: Session = SessionLocal()
    try:
        missing = [priority for priority in Priority if db.get(SlaPolicy, priority) is None]
        if missing:
            missing_labels = ", ".join([priority.value for priority in missing])
            raise RuntimeError(f"Missing SLA policies for priorities: {missing_labels}")
    finally:
        db.close()
