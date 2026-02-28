from __future__ import annotations

from fastapi import Depends, FastAPI, HTTPException, status
from sqlalchemy.orm import Session

from app.db import engine, get_db
from app.models import Base, AdUser
from app.schemas import AdUserRead
from app.seed import seed_users

app = FastAPI(title="DeskPulse Mock AD", version="0.1.0")


@app.on_event("startup")
def startup() -> None:
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        seed_users(db, count=100)


@app.get("/mock-ad/users/{employee_id}", response_model=AdUserRead)
def get_user(employee_id: str, db: Session = Depends(get_db)) -> AdUserRead:
    user = db.query(AdUser).filter(AdUser.employee_id == employee_id).first()
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return AdUserRead.model_validate(user)
