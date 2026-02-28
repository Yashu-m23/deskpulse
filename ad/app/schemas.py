from __future__ import annotations

from pydantic import BaseModel, ConfigDict


class AdUserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    employee_id: str
    first_name: str
    last_name: str
    email: str
    department: str
    manager_employee_id: str | None
    is_active: bool
