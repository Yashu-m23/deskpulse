from fastapi import APIRouter

from app.api.routes import (
    auth_router,
    assets_router,
    health_router,
    on_call_shifts_router,
    sla_policies_router,
    tickets_router,
)

api_router = APIRouter()
api_router.include_router(auth_router)
api_router.include_router(assets_router)
api_router.include_router(health_router)
api_router.include_router(on_call_shifts_router)
api_router.include_router(sla_policies_router)
api_router.include_router(tickets_router)
